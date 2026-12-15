// 실제 빌드 앱의 DOM과 CSS를 검사한다. 격자는 합성 그림이며 게임 자산을 사용하지 않는다.
// 실행 예: NODE_PATH를 공용 node_modules로 지정한 뒤 node tools/test-lane-layout.mjs [--baseline]
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const baseline = process.argv.includes('--baseline');
const urlArgument = process.argv.find(value => value.startsWith('--url='));
const appUrl = urlArgument?.slice('--url='.length) ?? process.env.LAYOUT_URL ?? 'http://127.0.0.1:8804/dbzrpg/';
const cdpUrl = process.env.HARNESS_CDP_URL ?? 'http://127.0.0.1:9222';
const outputName = process.argv.find(value => value.startsWith('--output='))?.slice('--output='.length) ?? (baseline ? 'before' : 'after');
if (!/^[a-z0-9-]+$/.test(outputName)) throw new Error('결과 폴더 이름에는 영문 소문자·숫자·하이픈만 허용함');
const outputDirectory = path.join(root, 'local', 'feedback', 'lane-layout', outputName);
const devices = [
  { name: 'iphone-390', width: 390, height: 844, notch: true },
  { name: 'iphone-430', width: 430, height: 932, notch: true },
  { name: 'iphone-se', width: 375, height: 667, notch: false },
  { name: 'browser-short', width: 375, height: 548, notch: false, safeModes: ['native'], portraitOnly: true },
];
const deviceFilter = process.argv.find(value => value.startsWith('--device='))?.slice('--device='.length);
const selectedDevices = deviceFilter ? devices.filter(device => device.name === deviceFilter) : devices;
if (!selectedDevices.length) throw new Error('해당 시험 기기가 없음');
// 같은 페이지에서 연결·해제와 세로→가로→세로 회전을 연속 실행한다.
const sequence = [
  { orientation: 'portrait', physical: false, state: 'touch' },
  { orientation: 'portrait', physical: true, state: 'physical' },
  { orientation: 'portrait', physical: false, state: 'restored' },
  { orientation: 'landscape', physical: false, state: 'touch-rotated' },
  { orientation: 'landscape', physical: true, state: 'physical' },
  { orientation: 'landscape', physical: false, state: 'restored' },
  { orientation: 'portrait', physical: false, state: 'rotation-return' },
];
const report = {
  schemaVersion: 1,
  startedAt: new Date().toISOString(),
  baseline,
  url: appUrl,
  evidence: 'synthetic: 실제 앱 DOM 위에 저작권 없는 테스트 격자를 표시함. 실제 게임 실행 및 iPhone Safari 검증과 구분함.',
  limitations: [
    'Chromium의 모바일 viewport 검사이며 Safari의 실제 주소창·홈 화면·노치 동작은 별도 기기 확인이 필요함.',
    'iphone-se의 mock은 stress-safe 조건이다. 375×667에도 위 47px·아래 34px를 추가하며 실제 SE에 노치가 있다는 의미가 아니다.',
  ],
  browser: {},
  cases: [],
  scenarios: [],
  infrastructureErrors: [],
};

await mkdir(outputDirectory, { recursive: true });

function errorText(error) {
  return error instanceof Error ? error.stack ?? error.message : String(error);
}

function desiredInsets(orientation) {
  // 가장 작은 세로 화면도 같은 여백을 적용해 남은 패드 공간을 압박한다.
  return orientation === 'portrait'
    ? { top: 47, right: 0, bottom: 34, left: 0 }
    : { top: 0, right: 47, bottom: 21, left: 47 };
}

async function openBrowser() {
  // 별도 Chrome 실행은 이 환경에서 EPERM이므로 공유 CDP의 새 context만 사용한다.
  const browser = await chromium.connectOverCDP(cdpUrl, { timeout: 15000 });
  report.browser = { mode: 'cdp', endpoint: cdpUrl, version: browser.version() };
  // CDP 연결에서 close는 이 클라이언트 연결을 끊는다. 기존 탭은 조작하지 않는다.
  return { browser, close: () => browser.close() };
}

async function readInsets(page) {
  return page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;pointer-events:none;visibility:hidden;padding-top:env(safe-area-inset-top,0px);padding-right:env(safe-area-inset-right,0px);padding-bottom:env(safe-area-inset-bottom,0px);padding-left:env(safe-area-inset-left,0px)';
    document.body.append(probe);
    const style = getComputedStyle(probe);
    const insets = { top: parseFloat(style.paddingTop), right: parseFloat(style.paddingRight), bottom: parseFloat(style.paddingBottom), left: parseFloat(style.paddingLeft) };
    probe.remove();
    return insets;
  });
}

async function installSafeArea(page, session, mode, expected, originalCss) {
  await page.evaluate(() => document.getElementById('layout-test-safe-area')?.remove());
  if (mode === 'native') return { mechanism: 'original-css', effective: await readInsets(page), expected: null };
  let fallbackReason;
  try {
    await session.send('Emulation.setSafeAreaInsetsOverride', { insets: expected });
    const actual = await readInsets(page);
    if (Object.keys(expected).every(key => Math.abs(actual[key] - expected[key]) <= 0.1)) {
      return { mechanism: 'cdp-safe-area', effective: actual, expected };
    }
    fallbackReason = `CDP 명령 후 CSS env 값 불일치: ${JSON.stringify(actual)}`;
  } catch (error) {
    fallbackReason = errorText(error);
  }
  // 구형 Chromium에서는 원본 CSS를 수정하지 않고 치환한 사본만 마지막에 추가한다.
  let replacementCount = 0;
  const replacedCss = originalCss.replace(/env\(\s*safe-area-inset-(top|right|bottom|left)\s*(?:,\s*[^)]+)?\)/g, (_match, edge) => {
    replacementCount += 1;
    return `${expected[edge]}px`;
  });
  if (!replacementCount) throw new Error('safe-area 치환 대상 CSS env 선언을 찾지 못함');
  await page.evaluate(css => {
    const style = document.createElement('style');
    style.id = 'layout-test-safe-area';
    style.textContent = css;
    document.head.append(style);
  }, replacedCss);
  return { mechanism: 'stylesheet-copy-fallback', effective: expected, expected, replacementCount, fallbackReason };
}

async function settleLayout(page) {
  await page.evaluate(() => { delete globalThis.__layoutStable; });
  await page.waitForFunction(() => {
    const nodes = [...document.querySelectorAll('#screen, #canvas, #play, #pad, .dpad, .actions, #pad button, #pad button small')];
    const sample = JSON.stringify(nodes.map(node => {
      const rect = node.getBoundingClientRect();
      return [rect.x, rect.y, rect.width, rect.height].map(value => Math.round(value * 100) / 100);
    }));
    const previous = globalThis.__layoutStable;
    globalThis.__layoutStable = { sample, repeats: previous?.sample === sample ? previous.repeats + 1 : 0 };
    return globalThis.__layoutStable.repeats >= 4;
  }, undefined, { timeout: 10000, polling: 'raf' });
}

async function setPhysicalGamepad(page, connected) {
  const previousPolls = await page.evaluate(value => {
    globalThis.__layoutGamepad.connected = value;
    return globalThis.__layoutGamepad.polls;
  }, connected);
  // CSS 클래스를 직접 바꾸지 않는다. 앱의 실제 requestAnimationFrame 폴링 결과를 기다린다.
  await page.waitForFunction(({ connected, previousPolls }) =>
    globalThis.__layoutGamepad.polls > previousPolls && document.body.classList.contains('physical-pad') === connected,
  { connected, previousPolls }, { timeout: 10000, polling: 'raf' });
}

async function prepareFixture(page) {
  await page.goto(appUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
  // 최초 서비스워커 설치가 일으키는 reload가 끝난 실제 앱에만 fixture를 적용한다.
  await page.waitForFunction(() => {
    const offline = document.getElementById('offline')?.textContent ?? '';
    return !!navigator.serviceWorker.controller && document.readyState === 'complete' && /오프라인 준비 (완료|실패)/.test(offline);
  }, undefined, { timeout: 90000 });
  const boot = await page.evaluate(async () => {
    await document.fonts.ready;
    return { offline: document.getElementById('offline')?.textContent, isolated: crossOriginIsolated, controller: navigator.serviceWorker.controller?.scriptURL };
  });
  if (boot.offline !== '오프라인 준비 완료') throw new Error(`오프라인 앱 초기화 실패: ${JSON.stringify(boot)}`);
  await page.waitForSelector('#pad [data-control="confirm"]', { state: 'attached' });
  const originalCss = await page.evaluate(() => [...document.styleSheets].map(sheet => {
    try { return [...sheet.cssRules].map(rule => rule.cssText).join('\n'); }
    catch { throw new Error(`스타일시트를 읽지 못함: ${sheet.href}`); }
  }).join('\n'));
  await page.evaluate(() => {
    document.body.classList.add('playing');
    document.getElementById('screen').style.display = 'block';
    document.getElementById('play').style.display = 'block';
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('합성 격자를 그릴 Canvas 2D context가 없음');
    ctx.fillStyle = '#142332';
    ctx.fillRect(0, 0, 640, 480);
    for (let row = 0; row < 12; row += 1) {
      for (let column = 0; column < 16; column += 1) {
        ctx.fillStyle = (row + column) % 2 ? '#24394b' : '#1c2f41';
        ctx.fillRect(column * 40, row * 40, 40, 40);
      }
    }
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#5be3d6';
    ctx.strokeRect(2, 2, 636, 476);
    ctx.beginPath();
    ctx.moveTo(0, 240); ctx.lineTo(640, 240);
    ctx.moveTo(320, 0); ctx.lineTo(320, 480);
    ctx.stroke();
    ctx.fillStyle = '#07121ee8';
    ctx.fillRect(28, 178, 584, 124);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('SYNTHETIC / LAYOUT TEST', 320, 224);
    ctx.font = '22px sans-serif';
    ctx.fillText('640 x 480 - no game assets', 320, 265);
    canvas.dataset.evidence = 'synthetic';
  });
  return { boot, originalCss };
}

async function measure(page) {
  return page.evaluate(() => {
    const serializeRect = value => Object.fromEntries(['x', 'y', 'left', 'top', 'right', 'bottom', 'width', 'height'].map(key => [key, value[key]]));
    const rect = element => serializeRect(element.getBoundingClientRect());
    const visible = element => {
      const bounds = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return bounds.width > 0 && bounds.height > 0 && style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) !== 0;
    };
    const clippingAncestors = (element, bounds) => {
      const clipped = [];
      for (let ancestor = element; ancestor; ancestor = ancestor.parentElement) {
        const style = getComputedStyle(ancestor);
        const clipX = style.overflowX !== 'visible';
        const clipY = style.overflowY !== 'visible';
        if (!clipX && !clipY) continue;
        const edge = ancestor.getBoundingClientRect();
        const left = edge.left + ancestor.clientLeft;
        const top = edge.top + ancestor.clientTop;
        const clip = { left, top, right: left + ancestor.clientWidth, bottom: top + ancestor.clientHeight };
        if ((clipX && (bounds.left < clip.left - 1 || bounds.right > clip.right + 1)) || (clipY && (bounds.top < clip.top - 1 || bounds.bottom > clip.bottom + 1))) {
          clipped.push({ element: ancestor.id ? `#${ancestor.id}` : ancestor.tagName.toLowerCase(), overflowX: style.overflowX, overflowY: style.overflowY, rect: clip });
        }
      }
      return clipped;
    };
    return {
      viewport: { width: innerWidth, height: innerHeight },
      visualViewport: visualViewport ? { width: visualViewport.width, height: visualViewport.height, offsetTop: visualViewport.offsetTop, offsetLeft: visualViewport.offsetLeft } : null,
      scroll: {
        document: { width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight },
        body: { width: document.body.scrollWidth, height: document.body.scrollHeight },
        position: { x: scrollX, y: scrollY },
      },
      bodyClass: document.body.className,
      screen: rect(document.getElementById('screen')),
      canvas: rect(document.getElementById('canvas')),
      play: rect(document.getElementById('play')),
      screenVisible: visible(document.getElementById('screen')),
      playVisible: visible(document.getElementById('play')),
      synthetic: document.getElementById('canvas').dataset.evidence === 'synthetic',
      gamepad: { ...globalThis.__layoutGamepad, label: document.getElementById('gamepad').textContent },
      groups: ['.dpad', '.actions'].map(selector => {
        const group = document.querySelector(selector);
        return { selector, visible: visible(group), rect: rect(group), pointerEvents: getComputedStyle(group).pointerEvents };
      }),
      buttons: [...document.querySelectorAll('#pad button')].map(button => ({
        id: button.dataset.control ?? button.id,
        gameInput: button.hasAttribute('data-control'),
        visible: visible(button),
        rect: rect(button),
      })),
      labels: [...document.querySelectorAll('#pad button small')].map(label => {
        const button = label.closest('button');
        const range = document.createRange();
        range.selectNodeContents(label);
        const textRect = serializeRect(range.getBoundingClientRect());
        const shown = visible(button) && visible(label);
        return { button: button.dataset.control ?? button.id, text: label.textContent, visible: shown, rect: rect(label), textRect, clippedBy: shown ? clippingAncestors(label, textRect) : [] };
      }),
    };
  });
}

function inspect(measurement, viewport, insets, physical, reference) {
  const checks = [];
  const check = (name, passed, actual, expected) => checks.push({ name, passed, actual, expected });
  const close = (left, right, tolerance = 1) => Math.abs(left - right) <= tolerance;
  const landscape = viewport.width > viewport.height;
  const width = viewport.width - insets.left - insets.right;
  const height = viewport.height - insets.top - insets.bottom;
  const playableHeight = height - (landscape ? 0 : 44);
  const safeRect = { left: insets.left, top: insets.top, right: viewport.width - insets.right, bottom: viewport.height - insets.bottom };
  const inside = rectangle => rectangle.left >= safeRect.left - 1 && rectangle.top >= safeRect.top - 1 && rectangle.right <= safeRect.right + 1 && rectangle.bottom <= safeRect.bottom + 1;
  const overlap = (first, second) => {
    const overlapWidth = Math.min(first.right, second.right) - Math.max(first.left, second.left);
    const overlapHeight = Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top);
    // 동일 경계의 소수점 반올림만 허용하며 실제 겹침은 기록한다.
    return overlapWidth > 0.25 && overlapHeight > 0.25 ? { width: overlapWidth, height: overlapHeight, area: overlapWidth * overlapHeight } : null;
  };
  const game = measurement.screen;
  const shown = measurement.buttons.filter(button => button.visible);
  const inputs = measurement.buttons.filter(button => button.gameInput);
  check('요청한 viewport 크기', close(measurement.viewport.width, viewport.width, 0) && close(measurement.viewport.height, viewport.height, 0), measurement.viewport, viewport);
  check('문서에 가로·세로 스크롤 없음', ['document', 'body'].every(key => measurement.scroll[key].width <= viewport.width + 1 && measurement.scroll[key].height <= viewport.height + 1) && close(measurement.scroll.position.x, 0) && close(measurement.scroll.position.y, 0), measurement.scroll, { maximumWidth: viewport.width, maximumHeight: viewport.height, position: { x: 0, y: 0 } });
  check('실제 앱의 합성 플레이 화면 표시', measurement.screenVisible && measurement.playVisible && measurement.synthetic && measurement.bodyClass.split(' ').includes('playing'), { screen: measurement.screenVisible, play: measurement.playVisible, synthetic: measurement.synthetic, bodyClass: measurement.bodyClass }, 'playing 및 screen/play 표시, synthetic canvas');
  check('게임 화면 4:3', game.width > 0 && game.height > 0 && close(game.width, game.height * 4 / 3), { width: game.width, height: game.height }, 'width = height × 4/3 (±1px)');
  check('canvas가 게임 화면에 맞음', ['left', 'top', 'width', 'height'].every(key => close(game[key], measurement.canvas[key])), measurement.canvas, game);
  check('게임 화면이 안전 영역 안에 있음', inside(game), game, safeRect);
  check('상단 안전 영역과 세로 44px 확보', game.top >= insets.top + (landscape ? 0 : 44) - 1, game.top, `>= ${insets.top + (landscape ? 0 : 44)}px`);
  if (!landscape && !physical) check('세로 화면이 사용 가능한 폭을 채움', close(game.width, width), game.width, `${width}px (±1px)`);
  if (landscape && !physical) {
    const targetWidth = Math.min(width - 280, height * 4 / 3);
    check('가로 게임 화면 크기 하한', game.width >= targetWidth - 2 && game.height >= targetWidth * 3 / 4 - 2, { width: game.width, height: game.height }, { minimumWidth: targetWidth - 2, minimumHeight: targetWidth * 3 / 4 - 2, targetWidth, sideRailsAndGutters: 280 });
  }
  if (physical) {
    const maximumWidth = Math.min(width, playableHeight * 4 / 3);
    check('실물 패드 연결 시 최대 4:3 화면', close(game.width, maximumWidth, 2), game.width, `${maximumWidth}px (±2px)`);
  }
  check('앱 폴링이 실물 패드 상태에 반응함', measurement.gamepad.polls > 0 && measurement.bodyClass.split(' ').includes('physical-pad') === physical, { polls: measurement.gamepad.polls, bodyClass: measurement.bodyClass, label: measurement.gamepad.label }, physical ? 'physical-pad 추가' : 'physical-pad 제거');
  check('게임 입력 버튼 표시 상태', inputs.length === 14 && inputs.every(button => button.visible === !physical), inputs.map(button => ({ id: button.id, visible: button.visible })), physical ? '14개 입력 버튼 모두 숨김' : '14개 입력 버튼 모두 표시');
  check('일시정지와 소리 버튼 유지', ['pause', 'sound'].every(id => shown.some(button => button.id === id)), shown.filter(button => !button.gameInput).map(button => button.id), ['pause', 'sound']);
  const outsideButtons = shown.filter(button => !inside(button.rect));
  check('모든 표시 버튼이 안전 영역 안에 있음', outsideButtons.length === 0, outsideButtons, []);
  const clippedLabels = measurement.labels.filter(label => label.visible && (!inside(label.rect) || !inside(label.textRect) || label.clippedBy.length > 0));
  check('버튼 설명 글자 잘림 없음', clippedLabels.length === 0, clippedLabels, []);
  const buttonOverlaps = [];
  for (let first = 0; first < shown.length; first += 1) {
    for (let second = first + 1; second < shown.length; second += 1) {
      const intersection = overlap(shown[first].rect, shown[second].rect);
      if (intersection) buttonOverlaps.push({ first: shown[first].id, second: shown[second].id, ...intersection });
    }
  }
  check('버튼끼리 겹침 0', buttonOverlaps.length === 0, buttonOverlaps, []);
  const gameOverlaps = shown.filter(button => !physical || button.gameInput).flatMap(button => {
    const intersection = overlap(game, button.rect);
    return intersection ? [{ id: button.id, ...intersection }] : [];
  });
  check('게임 화면과 입력 컨트롤 겹침 0', gameOverlaps.length === 0, gameOverlaps, physical ? '게임 입력부 숨김; 유지하는 pause/sound는 게임 화면 겹침 검사에서 제외' : []);
  const groupOverlaps = measurement.groups.filter(group => group.visible).flatMap(group => {
    const intersection = overlap(game, group.rect);
    return intersection ? [{ selector: group.selector, ...intersection }] : [];
  });
  check('게임 화면과 패드 전체 터치 영역 겹침 0', groupOverlaps.length === 0, groupOverlaps, []);
  const systemButtonGameOverlaps = shown.filter(button => !button.gameInput).flatMap(button => {
    const intersection = overlap(game, button.rect);
    return intersection ? [{ id: button.id, ...intersection }] : [];
  });
  if (reference) {
    const stable = ['left', 'top', 'width', 'height'].every(key => close(game[key], reference.screen[key])) && measurement.buttons.every(button => {
      const previous = reference.buttons.find(candidate => candidate.id === button.id);
      return previous && previous.visible === button.visible && (!button.visible || ['left', 'top', 'width', 'height'].every(key => close(button.rect[key], previous.rect[key])));
    });
    check('연결 해제 또는 회전 후 원래 배치 복원', stable, game, reference.screen);
  }
  return { checks, observations: { systemButtonGameOverlaps, systemButtonGameOverlapExempt: physical } };
}

async function runScenario(browser, device, safeMode) {
  const safeProfile = safeMode === 'native' ? 'native' : device.notch ? 'mock-notch' : 'stress-safe';
  const scenario = { device: device.name, safeMode, safeProfile, boot: null, logs: [] };
  report.scenarios.push(scenario);
  const context = await browser.newContext({ viewport: { width: device.width, height: device.height }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  let page;
  try {
    await context.addInitScript(() => {
      globalThis.__layoutGamepad = { connected: false, polls: 0 };
      Object.defineProperty(navigator, 'getGamepads', {
        configurable: true,
        value: () => {
          const state = globalThis.__layoutGamepad;
          state.polls += 1;
          return state.connected ? [{ id: 'Synthetic standard gamepad / layout test', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) }] : [];
        },
      });
    });
    page = await context.newPage();
    page.on('pageerror', error => scenario.logs.push({ type: 'pageerror', message: errorText(error) }));
    page.on('console', message => { if (message.type() === 'error') scenario.logs.push({ type: 'console-error', message: message.text() }); });
    page.on('requestfailed', request => scenario.logs.push({ type: 'requestfailed', url: request.url(), message: request.failure()?.errorText }));
    page.on('response', response => { if (response.status() >= 400) scenario.logs.push({ type: 'http-error', status: response.status(), url: response.url() }); });
    await page.bringToFront();
    const session = await context.newCDPSession(page);
    const fixture = await prepareFixture(page);
    scenario.boot = fixture.boot;
    const references = new Map();
    for (const [index, step] of (device.portraitOnly ? sequence.slice(0, 3) : sequence).entries()) {
      const viewport = step.orientation === 'portrait' ? { width: device.width, height: device.height } : { width: device.height, height: device.width };
      const id = `${device.name}-${safeMode}-${String(index + 1).padStart(2, '0')}-${step.orientation}-${step.state}`;
      const result = { id, device: device.name, safeMode, safeProfile, viewport, orientation: step.orientation, physical: step.physical, state: step.state, evidence: 'synthetic', checks: [], errors: [] };
      report.cases.push(result);
      try {
        await page.setViewportSize(viewport);
        result.safeArea = await installSafeArea(page, session, safeMode, desiredInsets(step.orientation), fixture.originalCss);
        await setPhysicalGamepad(page, step.physical);
        await settleLayout(page);
        result.measurement = await measure(page);
        const referenceKey = `${step.orientation}-${step.physical}`;
        const inspected = inspect(result.measurement, viewport, result.safeArea.effective, step.physical, references.get(referenceKey));
        result.checks = inspected.checks;
        result.observations = inspected.observations;
        if (!references.has(referenceKey)) references.set(referenceKey, result.measurement);
      } catch (error) {
        result.errors.push(errorText(error));
      }
      try {
        const screenshot = path.join(outputDirectory, `${id}.png`);
        await page.screenshot({ path: screenshot, fullPage: false, animations: 'disabled', timeout: 15000 });
        result.screenshot = path.relative(root, screenshot).split(path.sep).join('/');
      } catch (error) {
        result.errors.push(`스크린숏 저장 실패: ${errorText(error)}`);
      }
      result.passed = result.errors.length === 0 && result.checks.length > 0 && result.checks.every(check => check.passed);
      console.log(`${result.passed ? 'PASS' : baseline ? 'BASELINE' : 'FAIL'} ${id}: ${result.checks.filter(check => !check.passed).map(check => check.name).join(', ') || (result.errors.length ? result.errors[0] : '검사 통과')}`);
    }
  } catch (error) {
    scenario.error = errorText(error);
    report.infrastructureErrors.push({ scenario: `${device.name}-${safeMode}`, error: scenario.error });
    if (page) {
      try {
        const screenshot = path.join(outputDirectory, `${device.name}-${safeMode}-setup-error.png`);
        await page.screenshot({ path: screenshot, timeout: 10000 });
        scenario.errorScreenshot = path.relative(root, screenshot).split(path.sep).join('/');
      } catch (captureError) {
        scenario.logs.push({ type: 'screenshot-error', message: errorText(captureError) });
      }
    }
  } finally {
    await context.close();
  }
}

let connection;
try {
  connection = await openBrowser();
  for (const device of selectedDevices) {
    for (const safeMode of device.safeModes ?? ['native', 'mock']) await runScenario(connection.browser, device, safeMode);
  }
} catch (error) {
  report.infrastructureErrors.push({ error: errorText(error) });
} finally {
  if (connection) {
    try { await connection.close(); }
    catch (error) { report.infrastructureErrors.push({ error: `브라우저 연결 정리 실패: ${errorText(error)}` }); }
  }
  report.finishedAt = new Date().toISOString();
  const failedChecks = report.cases.flatMap(result => result.checks.filter(check => !check.passed).map(check => ({ case: result.id, ...check })));
  const runtimeErrors = report.scenarios.flatMap(scenario => scenario.logs.filter(log => log.type === 'pageerror' || log.type === 'http-error').map(log => ({ scenario: `${scenario.device}-${scenario.safeMode}`, ...log })));
  report.summary = {
    expectedCases: selectedDevices.reduce((count, device) => count + (device.safeModes?.length ?? 2) * (device.portraitOnly ? 3 : sequence.length), 0),
    cases: report.cases.length,
    passedCases: report.cases.filter(result => result.passed).length,
    failedCases: report.cases.filter(result => !result.passed).length,
    failedChecks: failedChecks.length,
    runtimeErrors: runtimeErrors.length,
    infrastructureErrors: report.infrastructureErrors.length,
  };
  report.failedChecks = failedChecks;
  report.runtimeErrors = runtimeErrors;
  report.passed = report.summary.cases === report.summary.expectedCases && report.summary.failedCases === 0 && runtimeErrors.length === 0 && report.infrastructureErrors.length === 0;
  const reportPath = path.join(outputDirectory, 'results.json');
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(`${report.passed ? 'PASS' : baseline ? 'BASELINE' : 'FAIL'}: ${report.summary.passedCases}/${report.summary.expectedCases} 사례 통과, 실패 검사 ${failedChecks.length}개. 결과: ${path.relative(root, reportPath)}`);
  // 기준선 실행은 실패 항목을 보존하면서 종료 코드만 0으로 둔다.
  process.exitCode = report.passed || baseline ? 0 : 1;
}
