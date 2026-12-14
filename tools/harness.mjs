// 헤드리스 Chrome으로 시험 페이지(http://localhost:8790/)를 열어 게임을 실행하고
// 콘솔 로그·스크린숏을 local/feedback/<name>/ 에 남긴다. (Claude 시험용)
// 사용: node tools/harness.mjs <name> [steps.json]
//   steps.json: [{"wait":ms} | {"key":"Enter","hold":ms} | {"shot":"title"}]
import { chromium } from 'playwright-core';
import { createInterface } from 'node:readline';
import { mkdirSync, writeFileSync, readFileSync, appendFileSync } from 'node:fs';

const name = process.argv[2] ?? 'run';
const steps = process.argv[3] ? JSON.parse(readFileSync(process.argv[3], 'utf8')) : [{ wait: 40000 }, { shot: 'boot' }];
const out = `local/feedback/${name}`;
mkdirSync(out, { recursive: true });
const log = `${out}/console.txt`;
writeFileSync(log, '');

// Node spawn이 제한된 환경에서는 별도로 띄운 전용 Chrome에 연결한다.
const browser = process.env.HARNESS_CDP_URL
  ? await chromium.connectOverCDP(process.env.HARNESS_CDP_URL)
  : await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const ctx = await browser.newContext({ viewport: { width: 800, height: 600 } });
const page = await ctx.newPage();
page.on('console', (m) => appendFileSync(log, `[${m.type()}] ${m.text()}\n`));
page.on('pageerror', (e) => appendFileSync(log, `[pageerror] ${e.message}\n`));

await page.goto('http://localhost:8790/');
await page.waitForTimeout(4000); // coi-serviceworker 재적재
await page.goto('http://localhost:8790/');
await page.waitForTimeout(3000);
await page.mouse.click(400, 300);
const t0 = Date.now();
let ended = false;
async function runStep(s) {
  appendFileSync(log, `[step ${Date.now() - t0}ms] ${JSON.stringify(s)}\n`);
  if (s.wait) await page.waitForTimeout(s.wait);
  if (s.key) { await page.keyboard.down(s.key); await page.waitForTimeout(s.hold ?? 120); await page.keyboard.up(s.key); }
  if (s.shot) await page.screenshot({ path: `${out}/${s.shot}.png` });
  const txt = readFileSync(log, 'utf8');
  if (/terminating/.test(txt)) { ended = true; await page.screenshot({ path: `${out}/end.png` }); }
}
for (const s of steps) {
  await runStep(s);
  if (ended) break;
}
// 시험 장면을 유지하면서 표준 입력의 JSON 동작을 추가로 실행한다.
if (process.env.HARNESS_INTERACTIVE && !ended) {
  console.log(`HARNESS_READY ${out}`);
  const commands = createInterface({ input: process.stdin, terminal: false });
  for await (const line of commands) {
    if (line.trim() === 'quit') break;
    if (!line.trim()) continue;
    const command = JSON.parse(line);
    for (const step of Array.isArray(command) ? command : [command]) {
      await runStep(step);
      if (ended) break;
    }
    console.log(`HARNESS_STEP_DONE ended=${ended}`);
    if (ended) break;
  }
  commands.close();
  process.stdin.pause();
}
writeFileSync(`${out}/summary.txt`, `elapsed ${Date.now() - t0}ms, ended=${ended}\n`);
// ?? ?? WASM ?? ??? ???? ??? ????? CDP ??? ????.
let cleanupTimer;
await Promise.race([
  ctx.close(),
  new Promise((resolve) => { cleanupTimer = setTimeout(resolve, 5000); }),
]).finally(() => clearTimeout(cleanupTimer));
await browser.close();
