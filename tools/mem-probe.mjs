// 게임 실행 중 WASM 메모리 크기를 재는 시험 (Claude)
import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
const c = await b.newContext({ viewport:{width:390,height:844}, hasTouch:true, isMobile:true });
await c.addInitScript(() => {
  const M = WebAssembly.Memory; globalThis.__mems = [];
  WebAssembly.Memory = function (d) { const m = new M(d); globalThis.__mems.push({d, m}); return m; };
  WebAssembly.Memory.prototype = M.prototype;
});
const p = await c.newPage();
await p.goto(process.argv[2]); await p.waitForTimeout(5000);
if (!(await p.isVisible('#start'))) { await p.setInputFiles('#bundle', 'local/runner/aeth/aetherion.mkxpz'); await p.waitForSelector('#start', {state:'visible', timeout:300000}); }
await p.click('#start').catch(e=>console.log('no start', e.message));
for (let t = 0; t < (+process.argv[3]||120); t += 10) {
  await p.waitForTimeout(10000);
  const r = await p.evaluate(() => (globalThis.__mems||[]).map(x => [x.d.initial, x.d.maximum, x.d.shared, Math.round(x.m.buffer.byteLength/1048576)]));
  const last = await p.evaluate(() => document.querySelector('#runner-phase')?.textContent ?? '');
  console.log(t+10, 's', JSON.stringify(r), last.slice(0,120));
}
await p.screenshot({ path: 'local/feedback/mem-probe.png' });
await p.close(); process.exit(0);
