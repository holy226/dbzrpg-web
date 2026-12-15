// 실제 하네스 구조를 사용하는 분석 회귀 시험. 게임 자료는 사용하지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, parseJsonl, runCli } from './stability-analyze.mjs';

function metric(seconds, extra = {}) {
  return { elapsedMs: seconds * 1000, generation: 1, wasmBytes: [100, 50], heap: { used: 20, total: 40 },
    draws: 0, raf: seconds * 60, overlay: false, hidden: false, notice: '', canvasSha256: `frame-${seconds}`, canvasBytes: 1200, ...extra };
}
function run(seconds = 1200, start = 0) {
  return { metrics: Array.from({ length: Math.floor(seconds / 10) + 1 }, (_, i) => metric(start + i * 10)),
    errors: [], actions: [], soak: [{ elapsedMs: start * 1000, event: 'begin', requestedSeconds: seconds },
      { elapsedMs: (start + seconds) * 1000, event: 'end', seconds, cycles: 7, errors: [] }] };
}

test('전체 실행 30분이어도 단일 soak가 19분이면 통과하지 않는다', () => {
  const data = run(1140, 300); data.metrics.unshift(metric(0)); data.metrics.push(metric(1800));
  const result = analyze(data);
  assert.equal(result.status, 'FAIL');
  assert.equal(result.soaks[0].measuredSeconds, 1140);
  assert.equal(result.soaks[0].firstSample.elapsedMs, 300000);
  assert.equal(result.soaks[0].lastSample.elapsedMs, 1440000);
});

test('20분 동안 화면 해시가 변하면 워커 렌더링의 draws 0도 통과한다', () => {
  const result = analyze(run());
  assert.equal(result.status, 'PASS'); assert.equal(result.soaks[0].cycles, 7);
  assert.equal(result.soaks[0].generations[0].drawsDelta, 0);
  assert.equal(result.soaks[0].generations[0].rafDelta, 72000);
  assert.equal(result.soaks[0].visualChanges, 120);
});

test('진행하는 RAF만 있고 화면 해시 증거가 없으면 통과하지 않는다', () => {
  const data = run(); data.metrics.forEach(m => delete m.canvasSha256);
  assert.equal(analyze(data).status, 'FAIL');
});

test('정지 해시 30초는 확정 실패 대신 사람 검토가 필요한 REVIEW로 남긴다', () => {
  const data = run(); data.metrics.slice(1, 5).forEach(m => { m.canvasSha256 = 'same'; });
  const result = analyze(data), candidate = result.soaks[0].stallCandidates[0];
  assert.equal(result.status, 'REVIEW'); assert.equal(candidate.seconds, 30);
  assert.equal(candidate.startElapsedMs, 10000); assert.equal(candidate.endElapsedMs, 40000);
});

test('soak 통과 뒤 재가져오기 초기화 화면이 멈추면 전체 실행은 REVIEW다', () => {
  const data = run();
  for (let seconds = 1210; seconds <= 1320; seconds += 10) data.metrics.push(metric(seconds, { generation: 2, canvasSha256: 'black-startup' }));
  const result = analyze(data);
  assert.equal(result.soaks[0].status, 'PASS');
  assert.equal(result.status, 'REVIEW');
  assert.ok(result.reviewReasons.some(reason => reason.code === 'STALL_OUTSIDE_SOAK'));
  assert.equal(result.stallCandidates[0].seconds, 110);
});

test('begin/end가 20분이어도 첫 10초 표본만 있으면 관측 범위 부족으로 실패한다', () => {
  const data = run(); data.metrics = data.metrics.slice(0, 2);
  const result = analyze(data);
  assert.equal(result.status, 'FAIL'); assert.equal(result.soaks[0].activeSeconds, 10);
  assert.ok(result.soaks[0].failures.some(f => f.code === 'SAMPLE_COVERAGE'));
});

test('화면이 한 번만 변한 뒤 1190초 그대로면 자동 PASS 없이 REVIEW로 남긴다', () => {
  const data = run(); data.metrics.slice(1).forEach(m => { m.canvasSha256 = 'stuck'; });
  const result = analyze(data);
  assert.equal(result.status, 'REVIEW'); assert.equal(result.soaks[0].status, 'REVIEW');
  assert.equal(result.soaks[0].stallCandidates[0].seconds, 1190);
  assert.ok(result.reviewReasons.some(reason => reason.code === 'UNRESOLVED_STALL'));
});

test('첫 10초 이후 숨김이면 벽시계 20분을 활성 플레이 20분으로 세지 않는다', () => {
  const data = run(); data.metrics.filter(m => m.elapsedMs > 10000).forEach(m => { m.hidden = true; });
  const result = analyze(data);
  assert.equal(result.status, 'FAIL'); assert.equal(result.soaks[0].activeSeconds, 10);
  assert.ok(result.soaks[0].failures.some(f => f.code === 'INSUFFICIENT_ACTIVE_TIME'));
});

test('필수 Wasm/heap 메모리가 모두 빠진 실행은 화면이 진행해도 실패한다', () => {
  const data = run(); data.metrics.forEach(m => { delete m.wasmBytes; delete m.heap; });
  const result = analyze(data);
  assert.equal(result.status, 'FAIL'); assert.equal(result.soaks[0].missingMemorySamples, 121);
});

test('메모리는 일부 표본의 누락과 빈 Wasm 또는 heap.total 누락도 감춘 채 통과시키지 않는다', () => {
  for (const missing of [{ wasmBytes: [] }, { heap: null }, { heap: { used: 20 } }]) {
    const data = run(); Object.assign(data.metrics[60], missing);
    const result = analyze(data);
    assert.equal(result.status, 'FAIL'); assert.equal(result.soaks[0].missingMemorySamples, 1);
  }
});

test('표본 사이가 30초를 넘으면 양끝을 활성 시간으로 메워 통과시키지 않는다', () => {
  const data = run(1260); data.metrics = data.metrics.filter(m => m.elapsedMs <= 400000 || m.elapsedMs >= 460000);
  const result = analyze(data);
  assert.equal(result.status, 'FAIL'); assert.equal(result.soaks[0].coverage.maxSampleGapSeconds, 60);
  assert.equal(result.soaks[0].activeSeconds, 1200);
});

test('활성 표본이 20분이어도 soak 시작 또는 끝 관측이 30초 넘게 비면 실패한다', () => {
  for (const edge of ['start', 'end']) {
    const data = run(1250);
    data.metrics = data.metrics.filter(m => edge === 'start' ? m.elapsedMs >= 50000 : m.elapsedMs <= 1200000);
    const result = analyze(data);
    assert.equal(result.status, 'FAIL'); assert.equal(result.soaks[0].activeSeconds, 1200);
    assert.ok(result.soaks[0].failures.some(f => f.code === 'SAMPLE_COVERAGE'));
  }
});

test('관측 경계가 30초 이내이고 활성 관측 1200초면 정확한 경계값으로 통과한다', () => {
  const data = run(1260); data.metrics = data.metrics.filter(m => m.elapsedMs >= 30000 && m.elapsedMs <= 1230000);
  const result = analyze(data);
  assert.equal(result.status, 'PASS'); assert.equal(result.soaks[0].activeSeconds, 1200);
  assert.deepEqual(result.soaks[0].coverage, { startGapSeconds: 30, endGapSeconds: 30, maxSampleGapSeconds: 10, complete: true });
});

test('일시정지 표본이 낀 1200초는 실패하고 시간을 늘려 활성 1200초를 채우면 통과한다', () => {
  for (const [seconds, wanted, activeSeconds] of [[1200, 'FAIL', 1180], [1220, 'PASS', 1200]]) {
    const data = run(seconds); data.metrics[60].overlay = true;
    const result = analyze(data);
    assert.equal(result.status, wanted); assert.equal(result.soaks[0].activeSeconds, activeSeconds);
    if (wanted === 'FAIL') assert.match(result.soaks[0].failures.find(f => f.code === 'INSUFFICIENT_ACTIVE_TIME').message, /연장/);
  }
});

test('overlay와 hidden 구간은 정지 후보와 플레이 진행 증거에서 제외한다', () => {
  const data = run(); data.metrics.forEach((m, i) => { m.canvasSha256 = 'same'; if (i < 60) m.overlay = true; else m.hidden = true; });
  const result = analyze(data); assert.equal(result.status, 'FAIL');
  assert.deepEqual(result.soaks[0].stallCandidates, []); assert.equal(result.soaks[0].visualChanges, 0);
});

test('전체 구간 해시 변화가 있어도 soak 내부 화면이 그대로면 통과하지 않는다', () => {
  const data = run(1200, 300); data.metrics.forEach(m => { m.canvasSha256 = 'same'; });
  data.metrics.unshift(metric(0)); data.metrics.push(metric(1800));
  const result = analyze(data); assert.equal(result.status, 'FAIL'); assert.equal(result.soaks[0].visualChanges, 0);
});

test('세대별 카운터 초기화를 가로질러 delta와 정지 후보를 합치지 않는다', () => {
  const data = run(); data.metrics = [metric(0, { draws: 100, raf: 100 }), metric(20, { draws: 120, raf: 200 }),
    metric(30, { generation: 2, draws: 2, raf: 3 }), metric(1200, { generation: 2, draws: 9, raf: 20 })];
  const result = analyze(data);
  assert.deepEqual(result.generations.map(g => [g.generation, g.drawsDelta, g.rafDelta]), [[1, 20, 100], [2, 7, 17]]);
});

test('메모리는 개별 Memory 최댓값과 합계를 구분해 first/min/max/last를 기록한다', () => {
  const data = run(); data.metrics = [metric(0, { wasmBytes: [100, 50], heap: { used: 30, total: 80 } }),
    metric(600, { wasmBytes: [200, 70], heap: { used: 10, total: 90 } }), metric(1200, { wasmBytes: [150], heap: { used: 40, total: 70 } })];
  const result = analyze(data);
  assert.deepEqual(result.memory.wasmTotalBytes, { count: 3, first: 150, min: 150, max: 270, last: 150 });
  assert.equal(result.memory.wasmLargestBytes.max, 200);
  assert.deepEqual(result.memory.jsHeapUsedBytes, { count: 3, first: 30, min: 10, max: 40, last: 40 });
});

test('pageerror와 command 오류 또는 OOB 진단은 20분 정상 진행보다 우선한다', () => {
  const data = run(); data.errors = [{ elapsedMs: 1000, type: 'pageerror', text: 'RuntimeError: memory access out of bounds' },
    { elapsedMs: 2000, type: 'command', text: '실행 오류가 관측되어 반복 시험 중단' }];
  data.metrics[10].notice = '실행 오류: memory access out of bounds';
  const result = analyze(data);
  assert.equal(result.status, 'FAIL'); assert.equal(result.errors.pageerror, 1); assert.equal(result.errors.command, 1);
  assert.equal(result.errors.outOfBounds, 2);
});

test('soak end에 담긴 런타임 오류와 열린 채 끝난 soak도 통과시키지 않는다', () => {
  const data = run(); data.soak[1].errors = [{ type: 'runtime', text: 'Aborted(native)' }];
  assert.equal(analyze(data).status, 'FAIL');
  data.soak.pop(); const result = analyze(data);
  assert.equal(result.status, 'FAIL'); assert.equal(result.soaks[0].complete, false); assert.equal(result.soaks[0].cycles, null);
});

test('두 짧은 soak의 시간을 합쳐 20분으로 만들지 않는다', () => {
  const a = run(600), b = run(600, 700);
  const result = analyze({ ...a, metrics: [...a.metrics, ...b.metrics], soak: [...a.soak, ...b.soak] });
  assert.equal(result.status, 'FAIL'); assert.deepEqual(result.soaks.map(s => s.measuredSeconds), [600, 600]);
});

test('actions의 실행 종류를 세며 완료되지 않은 명령도 성공으로 세지 않는다', () => {
  const data = run(); data.actions = [{ elapsedMs: 100, command: { visibility: true, audio: true } },
    { elapsedMs: 200, command: { repeat: 3, keyRepeat: 'z' } }];
  const result = analyze(data);
  assert.equal(result.actions.count, 2); assert.equal(result.actions.commands.visibility, 1);
  assert.equal(result.actions.commands.audio, 1); assert.equal(result.actions.commands.repeat, 1);
});

test('잘린 JSONL과 객체가 아닌 줄을 버리고 통과시키지 않는다', () => {
  const parsed = parseJsonl('{"elapsedMs":0}\n\n{"elapsedMs":\n[]\n', 'metrics.jsonl');
  assert.equal(parsed.rows.length, 1); assert.deepEqual(parsed.errors.map(e => e.line), [3, 4]);
  assert.equal(analyze({ ...run(), inputErrors: parsed.errors }).status, 'FAIL');
});

test('CLI는 입력 없는 실행에서 사용법을 출력하고 실패 종료한다', () => {
  let stderr = '';
  const code = runCli([], { stdout() {}, stderr: value => { stderr += value; } });
  assert.equal(code, 2); assert.match(stderr, /사용법/);
});
