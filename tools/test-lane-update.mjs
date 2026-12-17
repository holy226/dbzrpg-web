// 실제 A/B 빌드와 서비스워커를 같은 포트에서 검증한다. 게임 자료와 증거는 local/에만 둔다.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(root, 'app', 'package.json'));
let chromium;
try { ({ chromium } = require('playwright-core')); }
catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND') throw error;
  // 레인 worktree에서는 원본 저장소의 기존 설치를 읽기 전용으로 재사용한다.
  ({ chromium } = createRequire(path.resolve(root, '..', 'rpg-web', 'package.json'))('playwright-core'));
}
const output = path.join(root, 'local', 'feedback', 'lane-update');
const snapshots = path.join(output, 'snapshots');
const url = 'http://127.0.0.1:8805/dbzrpg/';
const versions = ['update-test-a', 'update-test-b'];
const bundle = process.env.UPDATE_GAME_BUNDLE ?? 'D:/격신프리저2/rpg-web/local/runner/aeth/aetherion.mkxpz';
const skipBuild = process.argv.includes('--skip-build');
const shellOnly = process.argv.includes('--shell-only');
const probeOnly = process.argv.includes('--probe');
const group = process.argv.find(value => value.startsWith('--group='))?.slice(8);
assert.ok(!group || ['shell', 'starting', 'gameplay'].includes(group), '알 수 없는 시험 그룹');
const results = {
  startedAt: new Date().toISOString(), url, versions, cases: [], requests: [], browser: {},
  limitations: [
    'Chromium 자동 시험이며 실제 iPhone Safari 홈 화면 재개 동작은 별도 기기 확인이 필요함.',
    '복귀 이벤트는 document.visibilityState를 visible로 맞춘 합성 visibilitychange로 재현함.',
    '고정 파일 갱신 검사는 시험 서버가 runner JS 응답 끝에 붙이는 A/B 주석을 비교함. 실제 원본 및 빌드 파일은 수정하지 않음.',
    '시작 중 보호 검사는 실제 시작 버튼을 누른 뒤 저장소 지속 권한 요청만 지연함.',
    '공용 CDP가 확인창을 외부에서 자동 닫으므로 window.confirm 경계만 취소/수락 응답으로 대체하고 실제 버튼 경로 및 전달 문구를 기록함.',
  ],
};
await mkdir(output, { recursive: true });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const errorText = error => error?.stack ?? String(error);
let selected = versions[0];
let navigationDelay = 0;
let networkDown = false;
let browser;
let server;
const contexts = new Set();

async function openBrowser() {
  const profile = path.join(output, `chrome-profile-${Date.now()}`);
  try {
    // Playwright 기본 인자를 그대로 두고, 이 시험만의 프로필과 무음 인자를 추가한다.
    const persistent = await chromium.launchPersistentContext(profile, {
      executablePath: process.env.UPDATE_CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
      headless: true, args: ['--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    });
    browser = persistent.browser();
    results.browser = { mode: 'direct', version: browser.version(), profile, muteAudio: true };
    return () => persistent.close();
  } catch (error) {
    results.browser.directLaunchError = errorText(error);
    const endpoint = process.env.HARNESS_CDP_URL ?? 'http://127.0.0.1:9222';
    browser = await chromium.connectOverCDP(endpoint, { timeout: 15000 });
    results.browser = { ...results.browser, mode: 'cdp-new-context', endpoint, version: browser.version(), muteAudio: true };
    // CDP로 연결한 browser.close는 이 연결만 끊으며 사용자의 기존 탭을 닫지 않는다.
    return () => browser.close();
  }
}

async function build(version) {
  const log = [];
  const previousDirectory = process.cwd(), previousVersion = process.env.DBZRPG_BUILD_VERSION;
  const writes = [process.stdout.write, process.stderr.write];
  try {
    process.chdir(path.join(root, 'app'));
    process.env.DBZRPG_BUILD_VERSION = version;process.env.DBZRPG_DISPLAY_VERSION = version;
    for (const [index, stream] of [process.stdout, process.stderr].entries()) {
      stream.write = function (chunk, ...args) { log.push(String(chunk));return writes[index].call(this, chunk, ...args); };
    }
    // 자식 프로세스 생성이 막힌 환경에서도 실제 빌드 스크립트를 그대로 실행한다.
    await import(`${pathToFileURL(path.join(root, 'app', 'scripts', 'build.mjs')).href}?lane_update=${version}-${Date.now()}`);
  } finally {
    process.stdout.write = writes[0];process.stderr.write = writes[1];
    process.chdir(previousDirectory);
    if (previousVersion === undefined) delete process.env.DBZRPG_BUILD_VERSION;else process.env.DBZRPG_BUILD_VERSION = previousVersion;delete process.env.DBZRPG_DISPLAY_VERSION;
    await writeFile(path.join(output, `build-${version}.log`), log.join(''));
  }
  const target = path.resolve(snapshots, version);
  assert.equal(path.dirname(target), path.resolve(snapshots), '삭제 대상이 시험 snapshot 폴더를 벗어남');
  assert.ok(versions.includes(path.basename(target)), '알 수 없는 snapshot 삭제 대상');
  await rm(target, { recursive: true, force: true });
  await cp(path.join(root, 'app', 'dist'), target, { recursive: true });
  console.log(`BUILD ${version}`);
}

async function serve() {
  const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8' };
  server = createServer(async (req, res) => {
    if (networkDown) { results.requests.push({ time: Date.now(), type: 'network-blocked', path: req.url });req.socket.destroy();return; }
    const version = selected;
    const pathname = decodeURIComponent(new URL(req.url, url).pathname);
    const relative = pathname === '/dbzrpg/' ? 'index.html' : pathname.slice('/dbzrpg/'.length);
    const file = path.resolve(snapshots, version, relative);
    const base = path.resolve(snapshots, version) + path.sep;
    results.requests.push({ time: Date.now(), version, path: pathname, mode: req.headers['sec-fetch-mode'] });
    if (!pathname.startsWith('/dbzrpg/') || !file.startsWith(base)) { res.writeHead(404);res.end();return; }
    try {
      let body = await readFile(file);
      if (relative === 'runner/mkxp-z_libretro.js') body = Buffer.concat([body, Buffer.from(`\n/* lane-update-fixed:${version} */\n`)]);
      if (navigationDelay && pathname === '/dbzrpg/') await sleep(navigationDelay);
      if (res.destroyed) return;
      // 긴 HTTP 캐시에서도 앱이 SW와 고정 파일을 새로 받는지 확인한다.
      res.writeHead(200, { 'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000', 'Content-Length': body.length, 'X-Test-Build': version });
      res.end(body);
    } catch { res.writeHead(404);res.end('시험 파일 없음'); }
  });
  await new Promise((resolve, reject) => { server.once('error', reject);server.listen(8805, '127.0.0.1', resolve); });
}

async function context() {
  const value = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'allow' });
  contexts.add(value);
  await value.addInitScript(() => {
    // 공용 CDP에서도 이 시험 컨텍스트만 무음으로 유지한다. 시스템 음량은 변경하지 않는다.
    // 코어의 오디오 시계는 계속 진행시켜 실제 게임 초기화를 막지 않는다.
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (target, ...args) {
      if (target === this.context.destination) {
        const silent = this.context.createGain();silent.gain.value = 0;
        connect.call(silent, target);
        return connect.call(this, silent, ...args);
      }
      return connect.call(this, target, ...args);
    };
    globalThis.__updateAudioContexts = [];
    for (const name of ['AudioContext', 'webkitAudioContext']) {
      const Original = globalThis[name];
      if (Original) globalThis[name] = class extends Original {
        constructor(...args) { super(...args);globalThis.__updateAudioContexts.push(this); }
      };
    }
    document.addEventListener('play', event => { if (event.target instanceof HTMLMediaElement) event.target.muted = true; }, true);
    globalThis.__updateDocument = crypto.randomUUID();
  });
  return value;
}

async function closeContext(value) { contexts.delete(value);await value.close(); }

async function pageFor(value, version = selected) {
  const page = await value.newPage();
  await page.bringToFront();
  page.on('pageerror', error => results.requests.push({ type: 'pageerror', message: errorText(error) }));
  page.on('framenavigated', frame => { if (frame === page.mainFrame()) results.requests.push({ type: 'navigation', time: Date.now(), url: frame.url() }); });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await ready(page, version);
  return page;
}

async function ready(page, version) {
  await page.waitForFunction(expected => document.querySelector('#build-version')?.textContent === expected && document.querySelector('#offline')?.textContent === '오프라인 준비 완료' && navigator.serviceWorker.controller && crossOriginIsolated, version, { timeout: 120000 });
  // 이 Playwright 버전의 waitForFunction은 Promise 자체를 truthy로 처리하므로 비동기 응답은 명시적으로 반복한다.
  const deadline = Date.now() + 120000;
  while (true) {
    try {
      const active = await page.evaluate(async () => {
        const registration = await navigator.serviceWorker.getRegistration();
        return navigator.serviceWorker.controller?.state === 'activated' && registration?.active?.state === 'activated' && !registration.installing && !registration.waiting;
      });
      if (active && await workerVersion(page) === version) break;
    }
    catch (error) { if (!String(error).includes('Execution context was destroyed')) throw error; }
    assert.ok(Date.now() < deadline, `${version} 워커 활성화 시간 초과`);
    await sleep(100);
  }
  await page.waitForFunction(expected => document.querySelector('#build-version')?.textContent === expected && document.querySelector('#offline')?.textContent === '오프라인 준비 완료' && navigator.serviceWorker.controller?.state === 'activated' && crossOriginIsolated, version, { timeout: 30000 });
  assert.equal(await page.locator('#build-version-menu').textContent(), version);
}

async function foreground(page) {
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

async function workerVersion(page) {
  return page.evaluate(() => new Promise(resolve => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(null), 5000);
    channel.port1.onmessage = event => { clearTimeout(timer);channel.port1.close();resolve(event.data.version); };
    navigator.serviceWorker.controller.postMessage({ type: 'GET_VERSION' }, [channel.port2]);
  }));
}

async function stableDocument(page, token, delay = 800) {
  await sleep(delay);
  assert.equal(await page.evaluate(() => globalThis.__updateDocument), token, '보호해야 할 문서가 자동 재시작됨');
}

async function checkMessage(page, text, selector = '#app-updates .update-message') {
  await page.waitForFunction(({ selector, text }) => document.querySelector(selector)?.textContent === text, { selector, text }, { timeout: 20000 });
}

async function confirmAnswer(page, answer) {
  await page.evaluate(answer => {
    globalThis.__confirmCalls ??= [];
    window.confirm = text => {
      globalThis.__confirmCalls.push(text);
      sessionStorage.setItem('lane-update-confirm', JSON.stringify({ text, answer }));
      return answer;
    };
  }, answer);
}

async function caseRun(name, run) {
  const item = { name, startedAt: new Date().toISOString(), passed: false };
  results.cases.push(item);
  let page;
  try {
    await run(item, value => { page = value; });
    item.passed = true;
  } catch (error) { item.error = errorText(error); }
  if (page && !page.isClosed()) {
    try {
      item.state = await page.evaluate(() => ({ version: document.querySelector('#build-version')?.textContent, offline: document.querySelector('#offline')?.textContent, phase: document.querySelector('#runner-phase')?.textContent, status: document.querySelector('#status')?.textContent, updateMessages: [...document.querySelectorAll('.update-message')].map(node => node.textContent), diagnostics: document.querySelector('#diagnostic-log')?.value, playing: document.body.classList.contains('playing'), banner: document.querySelector('#update-banner')?.hidden === false, caches: null }));
      item.state.caches = await page.evaluate(() => caches.keys());
      item.screenshot = `local/feedback/lane-update/${name}.png`;
      await page.screenshot({ path: path.join(output, `${name}.png`), fullPage: true, timeout: 10000 });
    } catch (error) { item.captureError = errorText(error); }
  }
  item.finishedAt = new Date().toISOString();
  console.log(`${item.passed ? 'PASS' : 'FAIL'} ${name}${item.error ? ': ' + item.error.split('\n')[0] : ''}`);
  await writeFile(path.join(output, 'results.json'), JSON.stringify(results, null, 2));
  return item.passed;
}

async function shellCases() {
  selected = versions[0];
  const value = await context();
  let page;
  try {
    if (!await caseRun('initial-and-latest', async (item, capture) => {
      page = await pageFor(value);capture(page);
      const token = await page.evaluate(() => globalThis.__updateDocument);
      await page.click('#check-update');
      await checkMessage(page, `이미 최신 판입니다 (${versions[0]})`);
      await stableDocument(page, token);
      item.workerVersion = await workerVersion(page);
      assert.equal(item.workerVersion, versions[0]);
      item.fixedFile = await page.evaluate(async () => (await (await fetch('./runner/mkxp-z_libretro.js')).text()).slice(-100));
      assert.ok(item.fixedFile.includes(`lane-update-fixed:${versions[0]}`));
    })) return;
    await caseRun('manual-offline', async (_item, capture) => {
      capture(page);const token = await page.evaluate(() => globalThis.__updateDocument);
      networkDown = true;await value.setOffline(true);
      try { await page.click('#check-update');await checkMessage(page, '서버에 닿지 않습니다');await stableDocument(page, token); }
      finally { networkDown = false;await value.setOffline(false); }
    });
    await caseRun('one-reopen-a-to-b', async (item, capture) => {
      await page.close();selected = versions[1];page = await pageFor(value);capture(page);
      item.workerVersion = await workerVersion(page);assert.equal(item.workerVersion, versions[1]);
      item.fixedFile = await page.evaluate(async () => (await (await fetch('./runner/mkxp-z_libretro.js')).text()).slice(-100));
      assert.ok(item.fixedFile.includes(`lane-update-fixed:${versions[1]}`));
      const keys = await page.evaluate(() => caches.keys());
      item.cacheEntries = await page.evaluate(async () => {
        const entries = {};
        for (const name of await caches.keys()) entries[name] = (await (await caches.open(name)).keys()).map(request => request.url);
        return entries;
      });
      assert.equal(keys.filter(key => key.startsWith('dbzrpg-shell-')).length, 1, '이전 앱 캐시가 남음');
    });
    await caseRun('offline-reopen-b', async (_item, capture) => {
      await page.close();networkDown = true;await value.setOffline(true);
      try { page = await pageFor(value);capture(page); }
      finally { networkDown = false;await value.setOffline(false); }
    });
    await caseRun('slow-navigation-cache-fallback', async (item, capture) => {
      navigationDelay = 6000;
      try {
        const started = Date.now();await page.goto(url, { waitUntil: 'domcontentloaded' });
        item.navigationMs = Date.now() - started;capture(page);await ready(page, versions[1]);
        assert.ok(item.navigationMs >= 2500 && item.navigationMs < 5500, `3초 캐시 대체 범위 초과: ${item.navigationMs}ms`);
      } finally { navigationDelay = 0; }
    });
  } finally { await closeContext(value); }

  for (const manual of [false, true]) {
    selected = versions[0];const value = await context();
    try {
      await caseRun(manual ? 'manual-update-at-setup' : 'foreground-update-at-setup', async (item, capture) => {
        const page = await pageFor(value);capture(page);const token = await page.evaluate(() => globalThis.__updateDocument);
        selected = versions[1];
        if (manual) await page.click('#check-update');else await foreground(page);
        await ready(page, versions[1]);
        assert.notEqual(await page.evaluate(() => globalThis.__updateDocument), token);
        item.workerVersion = await workerVersion(page);assert.equal(item.workerVersion, versions[1]);
      });
    } finally { await closeContext(value); }
  }
}

async function startingCase() {
  selected = versions[0];const value = await context();
  try {
    await caseRun('starting-protection-and-notice-confirm', async (item, capture) => {
      let page = await pageFor(value);capture(page);
      // 게임 실행 전 await 지점을 멈추므로 가짜 게임 자료를 runner에 전달하지 않는다.
      await page.evaluate(() => new Promise((resolve, reject) => {
        const request = indexedDB.open('dbzrpg-web-v1', 1);
        request.onsuccess = () => {
          const db = request.result, tx = db.transaction('files', 'readwrite');
          tx.objectStore('files').put({ name: 'not-opened.mkxpz', size: 0, backend: 'opfs', label: '시작 지연 시험' }, 'active');
          tx.oncomplete = () => { db.close();resolve(); };tx.onerror = () => reject(tx.error);
        };request.onerror = () => reject(request.error);
      }));
      await page.close();page = await pageFor(value);capture(page);
      await page.evaluate(() => { navigator.storage.persist = () => new Promise(() => {}); });
      await page.click('#start');
      assert.equal(await page.locator('#start').isDisabled(), true);
      const token = await page.evaluate(() => globalThis.__updateDocument);
      selected = versions[1];await foreground(page);
      await page.waitForSelector('#update-banner:not([hidden])', { timeout: 120000 });
      await stableDocument(page, token);
      await confirmAnswer(page, false);
      await page.click('#update-notice');await stableDocument(page, token);
      item.cancelMessage = await page.evaluate(() => globalThis.__confirmCalls.at(-1));
      assert.equal(item.cancelMessage, '저장 안 한 진행은 사라집니다 — 계속?');
      await confirmAnswer(page, true);
      await page.click('#update-notice');await ready(page, versions[1]);
      assert.notEqual(await page.evaluate(() => globalThis.__updateDocument), token);
      item.accepted = await page.evaluate(() => JSON.parse(sessionStorage.getItem('lane-update-confirm')));
      assert.deepEqual(item.accepted, { text: item.cancelMessage, answer: true });
    });
  } finally { await closeContext(value); }
}

async function setBundle(page, value) {
  if (results.browser.mode === 'direct') await page.setInputFiles('#bundle', bundle);
  else {
    // 파일 바이트를 CDP 메시지에 싣지 않고 로컬 경로를 Chrome의 실제 파일 입력에 지정한다.
    const session = await value.newCDPSession(page);
    try {
      const { root: document } = await session.send('DOM.getDocument');
      const { nodeId } = await session.send('DOM.querySelector', { nodeId: document.nodeId, selector: '#bundle' });
      await session.send('DOM.setFileInputFiles', { nodeId, files: [path.resolve(bundle)] });
    } finally { await session.detach(); }
  }
  await page.waitForSelector('#ready:not([hidden])', { timeout: 300000 });
}

async function gameplayCase() {
  selected = versions[0];const value = await context();
  try {
    await caseRun('running-manual-cancel-and-accept', async (item, capture) => {
      item.bundleBytes = (await stat(bundle)).size;
      const page = await pageFor(value);capture(page);await setBundle(page, value);
      await page.click('#start');
      await page.waitForFunction(() => document.querySelector('#diagnostic-log')?.value.includes('실행기 시작 호출 완료') && document.querySelector('#status')?.textContent === '', null, { timeout: 180000 });
      assert.equal(await page.locator('body').evaluate(node => node.classList.contains('playing')), true);
      // 대형 Ruby 스크립트 컴파일 이후 실제 화면과 브라우저 상태를 최대 60초 기록한다.
      item.runtimeSamples = [];
      for (const elapsed of [15, 30, 45, 60]) {
        await sleep(15000);
        await page.bringToFront();
        const sample = await page.evaluate(() => ({ visibility: document.visibilityState, hidden: document.hidden, audio: globalThis.__updateAudioContexts.map(context => ({ state: context.state, sampleRate: context.sampleRate, currentTime: context.currentTime })), phase: document.querySelector('#runner-phase')?.textContent, notice: document.querySelector('#runner-notice')?.textContent, status: document.querySelector('#status')?.textContent, overlay: document.querySelector('#overlay')?.hidden === false }));
        item.runtimeSamples.push({ elapsed, ...sample });
        await page.screenshot({ path: path.join(output, `running-${elapsed}s.png`), fullPage: true });
        console.log(`GAME ${elapsed}s ${JSON.stringify(sample)}`);
        if (sample.overlay) await page.click('#resume');
      }
      item.gameScreenshot = 'local/feedback/lane-update/running-before-update.png';
      await page.screenshot({ path: path.join(output, 'running-before-update.png'), fullPage: true });
      const token = await page.evaluate(() => globalThis.__updateDocument);
      await page.click('#pause');
      assert.equal(await page.locator('#build-version-menu').textContent(), versions[0]);
      selected = versions[1];
      await foreground(page);
      await page.waitForSelector('#update-banner:not([hidden])', { timeout: 120000 });
      await stableDocument(page, token, 1800);
      assert.equal(await page.locator('#build-version').textContent(), versions[0]);
      await confirmAnswer(page, false);
      await page.click('#check-update-menu');
      await page.waitForFunction(() => globalThis.__confirmCalls?.length > 0);
      item.cancelMessage = await page.evaluate(() => globalThis.__confirmCalls.at(-1));
      assert.equal(item.cancelMessage, '저장 안 한 진행은 사라집니다 — 계속?');
      await page.waitForSelector('#update-banner:not([hidden])');
      await stableDocument(page, token, 1800);
      assert.equal(await page.locator('#build-version').textContent(), versions[0]);
      item.workerVersionWhilePlaying = await workerVersion(page);assert.equal(item.workerVersionWhilePlaying, versions[1]);
      await page.screenshot({ path: path.join(output, 'running-update-deferred.png'), fullPage: true });
      // 취소 뒤 복귀 이벤트가 와도 자동 재시작하지 않아야 한다.
      await foreground(page);await stableDocument(page, token);
      await confirmAnswer(page, true);
      await page.click('#check-update-menu');await ready(page, versions[1]);
      assert.notEqual(await page.evaluate(() => globalThis.__updateDocument), token);
      item.accepted = await page.evaluate(() => JSON.parse(sessionStorage.getItem('lane-update-confirm')));
      assert.deepEqual(item.accepted, { text: item.cancelMessage, answer: true });
    });
  } finally { await closeContext(value); }
}

let closeBrowser;
try {
  if (probeOnly) {
    closeBrowser = await openBrowser();
    const value = await context();const page = await value.newPage();await page.goto('about:blank');await closeContext(value);
    console.log(`PROBE ${results.browser.mode} ${results.browser.version}`);
  } else {
    if (!skipBuild) for (const version of versions) await build(version);
    for (const version of versions) assert.ok((await readFile(path.join(snapshots, version, 'sw.js'), 'utf8')).includes(version), `${version} snapshot 없음`);
    await serve();closeBrowser = await openBrowser();
    if (!group || group === 'shell') await shellCases();
    if (!group || group === 'starting') await startingCase();
    if ((!group && !shellOnly) || group === 'gameplay') await gameplayCase();
  }
} catch (error) { results.infrastructureError = errorText(error);console.error(results.infrastructureError); }
finally {
  for (const value of contexts) await value.close().catch(() => {});
  if (closeBrowser) await closeBrowser().catch(error => { results.cleanupError = errorText(error); });
  if (server) { server.closeAllConnections();await new Promise(resolve => server.close(resolve)); }
  results.finishedAt = new Date().toISOString();
  results.summary = { passed: results.cases.filter(item => item.passed).length, failed: results.cases.filter(item => !item.passed).length, shellOnly, group };
  const expected = group ? (group === 'shell' ? 7 : 1) : (shellOnly ? 8 : 9);
  results.passed = !results.infrastructureError && !results.cleanupError && results.summary.failed === 0 && (probeOnly || results.cases.length === expected);
  await writeFile(path.join(output, probeOnly ? 'browser-probe.json' : 'results.json'), JSON.stringify(results, null, 2));
  console.log(`${results.passed ? 'PASS' : 'FAIL'} lane-update ${results.summary.passed}/${results.cases.length}: ${output}`);
  process.exitCode = results.passed ? 0 : 1;
}
