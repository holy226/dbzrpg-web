// 시작 직후 코어를 인위로 멈춰(requestAnimationFrame 차단) 멈춤 감시 → 새로 열기 → 다시 시작이 되는지 본다 (Claude, 임시 탐침).
// 사용: [MEM_URL=...] [STALL_AFTER=Mount OPFS] node tools/stall-sim.mjs
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {writeFileSync,mkdirSync} from 'node:fs';
import {installLoadingMute} from './loading-harness.mjs';
const {chromium}=createRequire(resolve('../rpg-web/package.json'))('playwright-core');
const url=process.env.MEM_URL??'http://127.0.0.1:8821/dbzrpg/',after=process.env.STALL_AFTER??'Mount OPFS';
const out=resolve(process.env.MEM_OUT??'local/feedback/stall-sim');mkdirSync(out,{recursive:true});
const browser=await chromium.connectOverCDP(process.env.HARNESS_CDP_URL??'http://127.0.0.1:9222');
const context=await browser.newContext({viewport:{width:1280,height:1050},deviceScaleFactor:1,serviceWorkers:'block'});
const page=await context.newPage();const result={steps:[],errors:[]};
const step=(...a)=>{console.log(...a);result.steps.push(a.join(' '));};
page.on('pageerror',e=>result.errors.push(String(e.stack).slice(0,300)));
const diag=()=>page.evaluate(()=>document.querySelector('#diagnostic-log')?.value??'');
const waitStart=()=>page.waitForFunction(()=>{const s=document.querySelector('#start');return s&&!s.disabled&&!s.closest('[hidden]');},null,{timeout:300000});
try{
 await page.goto('chrome://version');if(!(await page.locator('#command_line').textContent()).includes('--mute-audio'))throw Error('음소거 인자 없음');
 await context.addInitScript(installLoadingMute);
 await context.route('**/*',async route=>{
  if(!['document','script'].includes(route.request().resourceType()))return route.continue();
  const response=await route.fetch();await route.fulfill({response,headers:{...response.headers(),'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'}});
 });
 await page.goto(url);await page.locator('#bundle').waitFor({state:'attached'});
 await page.evaluate(()=>{const e=document.createElement('input');e.type='file';e.id='qa7-seed';document.body.append(e);});
 const cdp=await context.newCDPSession(page),{root}=await cdp.send('DOM.getDocument');
 await cdp.send('Storage.overrideQuotaForOrigin',{origin:new URL(url).origin,quotaSize:4*1024**3});
 const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'#qa7-seed'});
 await cdp.send('DOM.setFileInputFiles',{nodeId,files:[resolve('../rpg-web/local/runner/aeth/aetherion.mkxpz')]});
 await page.evaluate(async()=>{
  const root=await navigator.storage.getDirectory(),file=document.querySelector('#qa7-seed').files[0];
  const w=await(await root.getFileHandle('audit.mkxpz',{create:true})).createWritable();await file.stream().pipeTo(w);
  const db=await new Promise((res,rej)=>{const r=indexedDB.open('dbzrpg-web-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});
  await new Promise((res,rej)=>{const t=db.transaction('files','readwrite');const s=t.objectStore('files');s.put({name:'audit.mkxpz',size:file.size,backend:'opfs',label:'멈춤 모의'},'active');s.put('basic','text-quality');t.oncomplete=res;t.onerror=()=>rej(t.error);});db.close();
 });
 await page.reload({waitUntil:'domcontentloaded'});await waitStart();
 await page.bringToFront();let t0=Date.now();await page.click('#start');
 while(Date.now()-t0<60000){const log=await diag();if(log.split('\n').some(l=>!l.startsWith('[이전 실행]')&&l.includes(after)))break;await page.waitForTimeout(50);}
 await page.evaluate(()=>{window.requestAnimationFrame=()=>0;});step('코어 멈춤 주입',((Date.now()-t0)/1000).toFixed(1)+'s');
 const reloaded=page.waitForEvent('framenavigated',{timeout:150000});
 await reloaded;step('페이지 새로 열림',((Date.now()-t0)/1000).toFixed(1)+'s');
 await waitStart();const status=await page.locator('#status').textContent();step('시작 화면 안내:',status);
 const prev=(await diag()).split('\n').filter(l=>l.startsWith('[이전 실행]')&&l.includes('시작 멈춤'));step('이전 실행 멈춤 기록:',prev.length,prev[0]?.slice(0,200)??'');
 t0=Date.now();await page.click('#start');let ok=false;
 while(Date.now()-t0<60000){const log=await diag();if(log.split('\n').some(l=>!l.startsWith('[이전 실행]')&&l.includes('Screen layout ready'))){ok=true;break;}await page.waitForTimeout(500);}
 step('다시 시작',ok?'타이틀 도달':'실패',((Date.now()-t0)/1000).toFixed(1)+'s');
 await page.screenshot({path:out+'/after.png'});
 result.ok=ok&&/새로 열었습니다/.test(status??'')&&prev.length>0;
}catch(e){result.errors.push(String(e.stack).slice(0,400));process.exitCode=1;}
finally{writeFileSync(out+'/result.json',JSON.stringify(result,null,1));console.log('ok',result.ok,'errors',result.errors);await context.close();await browser.close();}
