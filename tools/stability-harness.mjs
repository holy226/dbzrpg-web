// 레인 안정성 시험용. 게임 자료와 모든 실행 증거는 local/에만 기록한다.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync, appendFileSync, readFileSync } from 'node:fs';
import { resolve, relative } from 'node:path';
import { createInterface } from 'node:readline';
import { createHash } from 'node:crypto';

// 병렬 worktree는 패키지를 설치하지 않고 지정된 기존 도구를 읽기 전용으로 사용한다.
const require = createRequire(process.env.STABILITY_PACKAGE ?? resolve('../rpg-web/package.json'));
const { chromium } = require('playwright-core');

const out = resolve(process.env.STABILITY_OUT ?? 'local/feedback/lane-stability/run1');
const profile = resolve(process.env.STABILITY_PROFILE ?? 'local/chrome-lane-stability');
for (const p of [out, profile]) {
  const rel = relative(resolve('local'), p);
  if (!rel || rel.startsWith('..') || /^[A-Za-z]:/.test(rel)) throw Error('출력과 프로필은 local/ 아래여야 합니다.');
  mkdirSync(p, { recursive: true });
}
const url = process.env.STABILITY_URL ?? 'http://127.0.0.1:8803/dbzrpg/';
const bundle = process.env.STABILITY_BUNDLE ?? 'D:/격신프리저2/rpg-web/local/runner/aeth/aetherion.mkxpz';
const cdpUrl = process.env.HARNESS_CDP_URL;
const started = Date.now();
const events = [];
const log = (name, value) => appendFileSync(`${out}/${name}.jsonl`, JSON.stringify({ at: new Date().toISOString(), elapsedMs: Date.now() - started, ...value }) + '\n');
let context, page, cdp, browser, sampling = false, timer, failed = false, navigating = false;
let generation = 0;
function failure(type, error) {
  failed = true;
  const event = { type, text: error?.stack ?? String(error), generation };
  events.push(event); log('errors', event);
}
async function launch() {
  const options = {
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true,
    viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, acceptDownloads: true,
    args: ['--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  };
  if (cdpUrl) {
    browser ??= await chromium.connectOverCDP(cdpUrl);
    context = await browser.newContext({ viewport: options.viewport, hasTouch: true, isMobile: true, acceptDownloads: true });
  } else context = await chromium.launchPersistentContext(profile, options);
  await context.addInitScript(() => {
    const probe = globalThis.__stability = { documentId: crypto.randomUUID(), memories: [], draws: 0, raf: 0, audio: [] };
    const Memory = WebAssembly.Memory;
    WebAssembly.Memory = new Proxy(Memory, { construct(target, args) { const m = Reflect.construct(target, args); probe.memories.push(m); return m; } });
    for (const C of [globalThis.WebGLRenderingContext, globalThis.WebGL2RenderingContext]) {
      if (!C) continue;
      for (const name of ['drawArrays', 'drawElements', 'clear']) {
        const original = C.prototype[name];
        C.prototype[name] = function (...args) { probe.draws++; return original.apply(this, args); };
      }
    }
    for (const name of ['AudioContext', 'webkitAudioContext']) {
      if (!globalThis[name]) continue;
      globalThis[name] = new Proxy(globalThis[name], { construct(target, args) { const a = Reflect.construct(target, args); probe.audio.push(a); return a; } });
    }
    function tick() { probe.raf++; requestAnimationFrame(tick); } requestAnimationFrame(tick);
  });
  page = context.pages()[0] ?? await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('console', m => { log('console', { type: m.type(), text: m.text() }); if (/memory access out of bounds|Aborted\(|terminating|RGSS.*Error/i.test(m.text())) failure('runtime', m.text()); });
  page.on('pageerror', e => failure('pageerror', e));
  page.on('crash', () => failure('crash', '페이지 프로세스 종료'));
  cdp = await context.newCDPSession(page); await cdp.send('Performance.enable');
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelector('#offline')?.textContent === '오프라인 준비 완료', {}, { timeout: 120000 });
  generation++;
}
async function sample(label = 'periodic') {
  if (sampling || navigating || !page || page.isClosed()) return;
  sampling = true;
  try {
    const data = await Promise.race([page.evaluate(() => ({
      wasmBytes: (__stability.memories ?? []).map(m => m.buffer.byteLength),
      heap: performance.memory ? { used: performance.memory.usedJSHeapSize, total: performance.memory.totalJSHeapSize, limit: performance.memory.jsHeapSizeLimit } : null,
      draws: __stability.draws, raf: __stability.raf, audio: __stability.audio.map(a => ({ state: a.state, sampleRate: a.sampleRate })),
      phase: document.querySelector('#runner-phase')?.textContent, notice: document.querySelector('#runner-notice')?.textContent,
      overlay: !document.querySelector('#overlay')?.hidden, hidden: document.hidden,
    })), new Promise((_, reject) => { const t = setTimeout(() => reject(Error('표본 수집 8초 초과')), 8000); t.unref(); })]);
    const metrics = await Promise.race([cdp.send('Performance.getMetrics'), new Promise((_, reject) => { const t = setTimeout(() => reject(Error('CDP 표본 8초 초과')), 8000); t.unref(); })]);
    const canvas = await page.locator('#canvas').isVisible() ? await page.locator('#canvas').screenshot({ timeout: 8000 }) : null;
    const canvasSha256 = canvas ? createHash('sha256').update(canvas).digest('hex') : null;
    const diagnostic = await page.locator('#diagnostic-log').inputValue();
    writeFileSync(`${out}/diagnostic-log.txt`, diagnostic);
    for (const line of diagnostic.split('\n').filter(line => /memory access out of bounds|Aborted\(|terminating|RGSS.*Error/i.test(line))) {
      if (!events.some(e => e.text === line)) failure('diagnostic', line);
    }
    log('metrics', { generation, label, ...data, canvasSha256, canvasBytes: canvas?.length ?? 0, cdp: Object.fromEntries(metrics.metrics.filter(m => ['JSHeapUsedSize', 'JSHeapTotalSize', 'Nodes', 'Documents', 'TaskDuration'].includes(m.name)).map(m => [m.name, m.value])) });
    return data;
  } catch (e) { failure('sample', e); }
  finally { sampling = false; }
}
async function key(k, hold = 120, wait = 500) { await page.locator('#canvas').focus(); await page.keyboard.down(k); await page.waitForTimeout(hold); await page.keyboard.up(k); await page.waitForTimeout(wait); }
async function screenshot(name) { const bytes = await page.screenshot({ path: `${out}/${name}.png` }); log('screens', { name, sha256: createHash('sha256').update(bytes).digest('hex') }); }
async function saves(name) {
  const result = await page.evaluate(async () => {
    const root = await navigator.storage.getDirectory(), files = [];
    async function walk(dir, prefix) { for await (const [name, handle] of dir.entries()) { const path = prefix + name; if (handle.kind === 'directory') await walk(handle, path + '/'); else { const f = await handle.getFile(), data = await f.arrayBuffer(); const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)), b => b.toString(16).padStart(2, '0')).join(''); files.push({ path, size: f.size, sha256: hash }); } } }
    try { await walk(await root.getDirectoryHandle('saves'), 'saves/'); } catch (e) { if (e.name !== 'NotFoundError') throw e; }
    return files.sort((a,b) => a.path.localeCompare(b.path));
  });
  writeFileSync(`${out}/${name}.json`, JSON.stringify(result, null, 2)); return result;
}
async function action(c) {
  const supported = ['sequence', 'import', 'start', 'ready', 'down', 'key', 'repeat', 'up', 'tap', 'wait', 'visibility', 'audio', 'reload', 'reopen', 'restart', 'saves', 'backup', 'restore', 'shot', 'sample', 'eval', 'soak'];
  if (!c || typeof c !== 'object' || Array.isArray(c) || !supported.some(name => c[name])) throw Error('실행할 동작이 없는 명령입니다. JSON 배열 중첩과 필드 이름을 확인하세요.');
  log('actions', { command: c });
  if (c.sequence) for (const step of c.sequence) await action(step);
  if (c.import) {
    if (await page.locator('#ready').isVisible()) {
      await page.locator('#ready details').evaluate(el => { el.open = true; });
      await page.click('#replace');
    }
    await page.locator('#setup details').evaluate(el => { el.open = true; });
    if (cdpUrl) {
      const { root } = await cdp.send('DOM.getDocument');
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#bundle' });
      await cdp.send('DOM.setFileInputFiles', { nodeId, files: [resolve(bundle)] });
    } else await page.setInputFiles('#bundle', bundle);
    await page.waitForFunction(() => !document.querySelector('#ready').hidden && !document.querySelector('#bundle').disabled, {}, { timeout: 300000 });
  }
  if (c.start) { await page.click('#start'); await page.waitForTimeout(c.startWait ?? 40000); }
  if (c.ready) { await page.waitForFunction(() => document.querySelector('#diagnostic-log')?.value.split('\n').some(line => !line.startsWith('[이전 실행]') && line.includes('Found display driver')), {}, { timeout: c.readyTimeout ?? 180000 }); await page.waitForTimeout(5000); }
  if (c.down) { await page.locator('#canvas').focus(); for (const k of c.down) await page.keyboard.down(k); }
  if (c.key) await key(c.key, c.hold, c.wait);
  if (c.repeat) for (let i = 0; i < c.repeat; i++) await key(c.keyRepeat ?? 'z', c.hold ?? 100, c.interval ?? 500);
  if (c.up) for (const k of c.up) await page.keyboard.up(k);
  if (c.tap) await page.locator(c.tap).tap();
  if (c.wait && !c.key) await page.waitForTimeout(c.wait);
  if (c.visibility) {
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
    await page.waitForTimeout(400);
    await page.evaluate(() => { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); window.dispatchEvent(new Event('pageshow')); });
    await page.click('#resume');
  }
  if (c.audio) { await page.click('#sound'); await page.waitForTimeout(300); await page.click('#sound'); }
  if (c.reload) {
    navigating = true;
    try {
      while (sampling) await new Promise(resolve => setTimeout(resolve, 50));
      const oldId = await page.evaluate(() => { const id = __stability.documentId; setTimeout(() => location.reload(), 0); return id; });
      // SW+COOP 탐색에서 Playwright navigation 이벤트가 누락되어도 실제 새 문서로 확인한다.
      await page.waitForFunction(id => globalThis.__stability?.documentId && __stability.documentId !== id, oldId, { timeout: 120000 });
      generation++; await page.waitForSelector('#start', { state: 'visible', timeout: 120000 });
    } finally { navigating = false; }
  }
  if (c.reopen) {
    await page.goto('about:blank', { waitUntil: 'commit' }); await page.goto(url, { waitUntil: 'commit' }); generation++;
    await page.waitForSelector('#start', { state: 'visible', timeout: 120000 });
  }
  if (c.restart) {
    if (cdpUrl) throw Error('CDP 프로세스 재시작은 하네스 종료 후 전용 Chrome을 같은 프로필로 다시 실행해 시험하세요.');
    clearInterval(timer); await context.close(); await launch(); timer = setInterval(() => { void sample(); }, 10000);
  }
  if (c.saves) console.log('SAVES', JSON.stringify(await saves(c.saves)));
  if (c.backup) { await page.click('#pause'); const pending = page.waitForEvent('download'); await page.click('#export'); const download = await pending; await download.saveAs(`${out}/${c.backup}.zip`); await page.click('#resume'); }
  if (c.restore) { if (await page.locator('#pause').isVisible()) await page.click('#pause'); await page.setInputFiles('#restore', resolve(c.restore)); await page.waitForFunction(() => !document.querySelector('#reload').hidden); }
  if (c.shot) await screenshot(c.shot);
  if (c.sample) console.log('SAMPLE', JSON.stringify(await sample(c.sample)));
  if (c.eval) console.log('EVAL', JSON.stringify(await page.evaluate(c.eval)));
  if (c.soak) {
    const begin = Date.now(), duration = c.soak * 1000; let cycles = 0;
    log('soak', { event: 'begin', requestedSeconds: c.soak });
    while (Date.now() - begin < duration) {
      const steps = c.stepsFile ? JSON.parse(readFileSync(c.stepsFile, 'utf8').replace(/^\uFEFF/, '')) : c.steps;
      for (const step of steps) await action(step);
      cycles++; await screenshot(`soak-${String(cycles).padStart(3,'0')}`);
      console.log('SOAK', JSON.stringify({ cycles, seconds: Math.round((Date.now() - begin) / 1000), errors: events.length }));
      if (events.length) throw Error('실행 오류가 관측되어 반복 시험 중단');
    }
    const result = { seconds: (Date.now() - begin) / 1000, cycles, errors: events };
    writeFileSync(`${out}/soak-summary.json`, JSON.stringify(result, null, 2)); log('soak', { event: 'end', ...result });
  }
}
try {
  await launch(); timer = setInterval(() => { void sample(); }, 10000);
  console.log('READY', out);
  if (process.argv[2]) for (const command of JSON.parse(readFileSync(process.argv[2], 'utf8').replace(/^\uFEFF/, ''))) await action(command);
  const commands = createInterface({ input: process.stdin, terminal: false });
  for await (const line of commands) {
    if (line === 'quit') break;
    if (!line.trim()) continue;
    try { await action(JSON.parse(line)); console.log('DONE'); }
    catch (e) { failure('command', e); console.log('ERROR', e.message); }
  }
} catch (e) {
  failure('harness', e); console.error('HARNESS_ERROR', e.message);
} finally {
  clearInterval(timer);
  try {
    await sample('final');
    writeFileSync(`${out}/summary.json`, JSON.stringify({ elapsedSeconds: (Date.now() - started) / 1000, events }, null, 2));
  } finally { await context?.close(); }
  // 공유 CDP 브라우저와 다른 레인의 탭은 그대로 둔다.
  process.exitCode = failed ? 1 : 0;
  if (browser) process.exit(process.exitCode);
}
