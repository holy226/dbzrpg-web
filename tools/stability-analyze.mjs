// 하네스 JSONL을 읽어 전체 실행과 개별 soak 구간을 따로 판정한다.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const MIN_SECONDS = 1200, STALL_SECONDS = 30, MAX_SAMPLE_GAP_SECONDS = 30;
const number = value => typeof value === 'number' && Number.isFinite(value);
const active = row => row.overlay === false && row.hidden === false;
const hash = row => typeof row.canvasSha256 === 'string' && row.canvasSha256.length > 0 ? row.canvasSha256 : null;
const hasMemory = row => Array.isArray(row.wasmBytes) && row.wasmBytes.length > 0
  && row.wasmBytes.every(bytes => Number.isInteger(bytes) && bytes > 0)
  && number(row.heap?.used) && row.heap.used >= 0 && number(row.heap?.total)
  && row.heap.total > 0 && row.heap.total >= row.heap.used;
const issue = (code, message) => ({ code, message });
const stamp = row => row ? { at: row.at ?? null, elapsedMs: row.elapsedMs, generation: row.generation ?? null } : null;
const inRange = (row, start, end) => number(row.elapsedMs) && row.elapsedMs >= start && row.elapsedMs <= end;

export function parseJsonl(text, source = '입력') {
  const rows = [], errors = [];
  for (const [index, line] of text.replace(/^\uFEFF/, '').split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    try {
      const row = JSON.parse(line);
      if (!row || Array.isArray(row) || typeof row !== 'object') throw Error('JSON 객체가 아닙니다.');
      rows.push(row);
    } catch (error) { errors.push({ source, line: index + 1, message: error.message }); }
  }
  return { rows, errors };
}

function stats(values) {
  const valid = values.filter(number);
  return valid.length ? { count: valid.length, first: valid[0], min: Math.min(...valid), max: Math.max(...valid), last: valid.at(-1) } : null;
}

function memory(rows) {
  const wasm = rows.map(row => Array.isArray(row.wasmBytes) && row.wasmBytes.every(n => number(n) && n >= 0) ? row.wasmBytes : null);
  return {
    wasmTotalBytes: stats(wasm.map(values => values ? values.reduce((a, b) => a + b, 0) : null)),
    wasmLargestBytes: stats(wasm.map(values => values ? Math.max(0, ...values) : null)),
    wasmInstances: stats(wasm.map(values => values?.length)),
    jsHeapUsedBytes: stats(rows.map(row => row.heap?.used)), jsHeapTotalBytes: stats(rows.map(row => row.heap?.total)),
    cdpJsHeapUsedBytes: stats(rows.map(row => row.cdp?.JSHeapUsedSize)), cdpJsHeapTotalBytes: stats(rows.map(row => row.cdp?.JSHeapTotalSize)),
  };
}

function generationSummary(rows) {
  const groups = new Map();
  for (const row of rows) { const group = groups.get(row.generation) ?? []; group.push(row); groups.set(row.generation, group); }
  return [...groups].map(([generation, samples]) => {
    const first = samples[0], last = samples.at(-1), stallCandidates = [];
    let visualChanges = 0, activeMs = 0, maxSampleGapSeconds = 0, still = null;
    const finish = () => {
      if (still && (still.last.elapsedMs - still.first.elapsedMs) / 1000 >= STALL_SECONDS) {
        stallCandidates.push({ generation, startElapsedMs: still.first.elapsedMs, endElapsedMs: still.last.elapsedMs,
          seconds: (still.last.elapsedMs - still.first.elapsedMs) / 1000, canvasSha256: hash(still.first),
          samples: still.count, interpretation: '같은 화면이 관측된 구간입니다. 정상 정적 장면일 수 있습니다.' });
      }
      still = null;
    };
    for (let i = 0; i < samples.length; i++) {
      const row = samples[i], previous = samples[i - 1];
      if (previous) {
        const seconds = (row.elapsedMs - previous.elapsedMs) / 1000;
        maxSampleGapSeconds = Math.max(maxSampleGapSeconds, seconds);
        // 긴 누락 구간이나 정상 일시정지는 활성 관측 시간으로 메우지 않는다.
        if (seconds <= MAX_SAMPLE_GAP_SECONDS && active(row) && active(previous) && hash(row) && hash(previous)) {
          activeMs += row.elapsedMs - previous.elapsedMs;
          if (hash(row) !== hash(previous)) visualChanges++;
        }
        if (seconds > MAX_SAMPLE_GAP_SECONDS) finish();
      }
      // 숨김/관리 창/해시 누락은 연속 관측을 끊는다. 다른 세대와 합치지 않는다.
      if (!active(row) || !hash(row)) { finish(); continue; }
      if (still && hash(still.last) === hash(row)) { still.last = row; still.count++; }
      else { finish(); still = { first: row, last: row, count: 1 }; }
    }
    finish();
    const delta = name => number(first[name]) && number(last[name]) ? last[name] - first[name] : null;
    return { generation, sampleCount: samples.length, firstSample: stamp(first), lastSample: stamp(last),
      sampledSeconds: (last.elapsedMs - first.elapsedMs) / 1000, activeSeconds: activeMs / 1000, maxSampleGapSeconds,
      drawsDelta: delta('draws'), rafDelta: delta('raf'), canvasSampleCount: samples.filter(row => active(row) && hash(row)).length,
      visualChanges, memory: memory(samples), stallCandidates };
  });
}

function actionSummary(rows) {
  const commands = {}, kinds = ['import', 'start', 'key', 'repeat', 'down', 'up', 'tap', 'wait', 'visibility', 'audio', 'reload', 'restart', 'saves', 'backup', 'restore', 'shot', 'sample', 'eval', 'soak'];
  for (const row of rows) for (const kind of kinds) if (row.command?.[kind]) commands[kind] = (commands[kind] ?? 0) + 1;
  return { count: rows.length, commands, interpretation: '명령 요청 횟수이며 완료 또는 성공 횟수가 아닙니다.' };
}

function errorSummary(errors, metrics, soak) {
  const entries = [], seen = new Set();
  function add(row, source) {
    const text = typeof row.text === 'string' ? row.text : JSON.stringify(row.text ?? row);
    const type = row.type ?? 'runtime', key = JSON.stringify([source, type, text, row.generation ?? null, source === 'metrics' ? null : row.elapsedMs ?? null]);
    if (seen.has(key)) return;
    seen.add(key); entries.push({ source, type, text, elapsedMs: number(row.elapsedMs) ? row.elapsedMs : null,
      generation: row.generation ?? null, outOfBounds: /memory access out of bounds/i.test(text) });
  }
  for (const row of errors) add(row, 'errors');
  for (const row of metrics) {
    if (typeof row.notice === 'string' && row.notice.trim()) add({ ...row, type: 'notice', text: row.notice }, 'metrics');
    if (row.diagFatal) for (const text of Array.isArray(row.diagFatal) ? row.diagFatal : [row.diagFatal]) add({ ...row, type: 'diagnostic', text }, 'metrics');
  }
  for (const row of soak) if (Array.isArray(row.errors)) for (const error of row.errors) add({ elapsedMs: row.elapsedMs, ...error }, 'soak');
  const count = type => entries.filter(entry => entry.type === type).length;
  return { total: entries.length, outOfBounds: entries.filter(entry => entry.outOfBounds).length,
    pageerror: count('pageerror'), command: count('command'), sample: count('sample'), crash: count('crash'),
    notice: count('notice'), diagnostic: count('diagnostic'), entries };
}

export function analyze({ metrics = [], errors = [], soak = [], actions = [], inputErrors = [] } = {}) {
  const invalid = [...inputErrors], failures = [], windows = [];
  const ordered = (rows, source) => rows.filter((row, index) => {
    if (number(row.elapsedMs) && row.elapsedMs >= 0) return true;
    invalid.push({ source, row: index + 1, message: '유효한 elapsedMs가 없습니다.' }); return false;
  }).toSorted((a, b) => a.elapsedMs - b.elapsedMs);
  const samples = ordered(metrics, 'metrics'), marks = ordered(soak, 'soak'), commands = ordered(actions, 'actions');
  for (const [index, row] of samples.entries()) {
    if (!Number.isInteger(row.generation) || !number(row.draws) || !number(row.raf)) invalid.push({ source: 'metrics', row: index + 1, message: '세대 또는 draws/raf 카운터가 없습니다.' });
  }
  let open = null;
  for (const row of marks) {
    if (row.event === 'begin') {
      if (open) windows.push({ begin: open, end: null, limit: row.elapsedMs });
      open = row;
    } else if (row.event === 'end') {
      if (open) { windows.push({ begin: open, end: row, limit: row.elapsedMs }); open = null; }
      else invalid.push({ source: 'soak', elapsedMs: row.elapsedMs, message: 'begin 없는 end입니다.' });
    } else invalid.push({ source: 'soak', elapsedMs: row.elapsedMs, message: '알 수 없는 soak 이벤트입니다.' });
  }
  if (open) windows.push({ begin: open, end: null, limit: Infinity });
  const observedErrors = errorSummary(errors, samples, marks);
  const soaks = windows.map(({ begin, end, limit }, index) => {
    const selected = samples.filter(row => inRange(row, begin.elapsedMs, limit)), generations = generationSummary(selected);
    const visualChanges = generations.reduce((sum, group) => sum + group.visualChanges, 0);
    const activeSeconds = generations.reduce((sum, group) => sum + group.activeSeconds, 0);
    const stallCandidates = generations.flatMap(group => group.stallCandidates);
    const reviewReasons = stallCandidates.length ? [issue('UNRESOLVED_STALL', '30초 이상 같은 화면인 구간이 있습니다. 화면 증거를 사람이 검토해야 합니다.')] : [];
    const missingMemorySamples = selected.filter(row => !hasMemory(row)).length;
    const measuredSeconds = end ? (end.elapsedMs - begin.elapsedMs) / 1000 : null;
    const coverage = {
      startGapSeconds: selected.length ? (selected[0].elapsedMs - begin.elapsedMs) / 1000 : null,
      endGapSeconds: selected.length && end ? (end.elapsedMs - selected.at(-1).elapsedMs) / 1000 : null,
      maxSampleGapSeconds: selected.length >= 2 ? Math.max(...selected.slice(1).map((row, i) => (row.elapsedMs - selected[i].elapsedMs) / 1000)) : null,
    };
    coverage.complete = selected.length >= 2 && Object.values(coverage).every(value => number(value) && value <= MAX_SAMPLE_GAP_SECONDS);
    const reasons = [];
    if (!end) reasons.push(issue('INCOMPLETE', 'soak 종료 기록이 없습니다.'));
    if (measuredSeconds !== null && measuredSeconds < MIN_SECONDS) reasons.push(issue('TOO_SHORT', '이 soak의 실측 시간이 20분 미만입니다.'));
    if (selected.length < 2) reasons.push(issue('INSUFFICIENT_SAMPLES', 'soak 내부 표본이 두 개 미만입니다.'));
    if (!coverage.complete) reasons.push(issue('SAMPLE_COVERAGE', 'soak 시작·끝 및 표본 사이에 30초를 넘는 관측 공백이 있거나 관측 범위가 부족합니다.'));
    if (activeSeconds < MIN_SECONDS) reasons.push(issue('INSUFFICIENT_ACTIVE_TIME', `활성 관측은 ${activeSeconds}초로 1200초 미만입니다. 숨김·관리 창·관측 공백을 제외하고 시간을 연장해야 합니다.`));
    if (missingMemorySamples) reasons.push(issue('MISSING_MEMORY', `${missingMemorySamples}개 표본에 필수 Wasm 또는 heap used/total 메모리 값이 없습니다.`));
    if (!visualChanges) reasons.push(issue('NO_VISUAL_PROGRESS', 'soak의 활성 구간에서 화면 해시 변화가 관측되지 않았습니다.'));
    const scopedErrors = observedErrors.entries.filter(row => row.elapsedMs === null || inRange(row, begin.elapsedMs, limit));
    if (scopedErrors.length) reasons.push(issue('ERRORS', 'soak 구간에 오류 기록이 있습니다.'));
    return { index: index + 1, complete: !!end, status: reasons.length ? 'FAIL' : reviewReasons.length ? 'REVIEW' : 'PASS', failures: reasons, reviewReasons,
      begin: stamp(begin), end: stamp(end), requestedSeconds: begin.requestedSeconds ?? null, measuredSeconds,
      reportedSeconds: end?.seconds ?? null, cycles: Number.isInteger(end?.cycles) ? end.cycles : null,
      firstSample: stamp(selected[0]), lastSample: stamp(selected.at(-1)),
      sampledSeconds: selected.length >= 2 ? (selected.at(-1).elapsedMs - selected[0].elapsedMs) / 1000 : 0,
      sampleCount: selected.length, activeSeconds, coverage, missingMemorySamples, visualChanges, memory: memory(selected), generations,
      stallCandidates, errors: scopedErrors,
      actions: actionSummary(commands.filter(row => inRange(row, begin.elapsedMs, limit))) };
  });
  if (invalid.length) failures.push(issue('INVALID_INPUT', '손상되거나 필수 값이 없는 입력 기록이 있습니다.'));
  if (!samples.length) failures.push(issue('NO_METRICS', '메트릭 표본이 없습니다.'));
  if (!soaks.length) failures.push(issue('NO_SOAK', 'soak 구간 기록이 없습니다.'));
  if (soaks.some(run => run.status === 'FAIL')) failures.push(issue('SOAK_FAILED', '통과 조건을 충족하지 못한 soak 구간이 있습니다.'));
  if (observedErrors.total) failures.push(issue('ERRORS', '실행 또는 명령 오류 기록이 있습니다.'));
  const generations = generationSummary(samples);
  const reviewReasons = soaks.flatMap(run => run.reviewReasons.map(reason => ({ ...reason, soakIndex: run.index })));
  const outsideStalls = generations.flatMap(group => group.stallCandidates).filter(candidate => !soaks.some(run =>
    run.end && candidate.startElapsedMs >= run.begin.elapsedMs && candidate.endElapsedMs <= run.end.elapsedMs));
  if (outsideStalls.length) reviewReasons.push(issue('STALL_OUTSIDE_SOAK', 'soak 밖의 시작 또는 후속 실행에 30초 이상 같은 화면인 구간이 있습니다. 해당 화면과 로그를 검토해야 합니다.'));
  return { schemaVersion: 2, status: failures.length ? 'FAIL' : reviewReasons.length ? 'REVIEW' : 'PASS', failures, reviewReasons,
    policy: { minimumSoakSeconds: MIN_SECONDS, minimumActiveSeconds: MIN_SECONDS, stallCandidateSeconds: STALL_SECONDS,
      maximumSampleGapSeconds: MAX_SAMPLE_GAP_SECONDS, maximumBoundaryGapSeconds: MAX_SAMPLE_GAP_SECONDS,
      requiredMemoryFields: ['wasmBytes', 'heap.used', 'heap.total'],
      activeTimeEvidence: '동일 세대에서 두 표본 모두 활성이고 화면 해시가 있으며 간격이 30초 이내인 시간만 합산합니다. 숨김·관리 창 이후에는 실행 시간을 연장해야 할 수 있습니다.',
      progressEvidence: '활성 상태에서 연속 표본의 canvasSha256 변화. draws/raf 증가는 통과 증거로 대신하지 않습니다.',
      limitations: '해시 변화는 화면 변화 증거이며 실제 필드·전투 진행은 화면 증거 검토가 필요합니다. 정지 후보는 확정 오류가 아니지만 미검토 상태는 REVIEW로 남기며 자동 통과하지 않습니다.' },
    firstSample: stamp(samples[0]), lastSample: stamp(samples.at(-1)), sampleCount: samples.length,
    memory: memory(samples), generations, stallCandidates: generations.flatMap(group => group.stallCandidates),
    soaks, errors: observedErrors, actions: actionSummary(commands), inputErrors: invalid };
}

export function analyzeDirectory(directory) {
  const input = { inputErrors: [] }, files = [];
  for (const name of ['metrics', 'errors', 'soak', 'actions']) {
    const path = resolve(directory, `${name}.jsonl`);
    try {
      const parsed = parseJsonl(readFileSync(path, 'utf8'), `${name}.jsonl`);
      input[name] = parsed.rows; input.inputErrors.push(...parsed.errors); files.push({ name: `${name}.jsonl`, present: true, rows: parsed.rows.length });
    } catch (error) {
      input[name] = []; files.push({ name: `${name}.jsonl`, present: false, rows: 0 });
      // 오류가 없으면 errors.jsonl 자체가 생성되지 않는다. 나머지는 판정 조건에서 다룬다.
      if (error.code !== 'ENOENT' || name === 'metrics') input.inputErrors.push({ source: path, message: error.message });
    }
  }
  return { ...analyze(input), directory: resolve(directory), files };
}

export function runCli(args, output = { stdout: value => process.stdout.write(value), stderr: value => process.stderr.write(value) }) {
  if (args.length !== 1 || args[0].startsWith('-')) {
    output.stderr('사용법: node tools/stability-analyze.mjs <로그 디렉터리>\nJSON은 표준 출력으로 기록합니다. 종료 코드: PASS=0, FAIL/REVIEW=1, 사용법 오류=2.\n');
    return 2;
  }
  const result = analyzeDirectory(args[0]); output.stdout(JSON.stringify(result, null, 2) + '\n');
  return result.status === 'PASS' ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = runCli(process.argv.slice(2));
