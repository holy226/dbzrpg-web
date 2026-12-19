// 매번 새 저장소에서 "번들 넣기 → 재준비(마이그레이션) → 바로 시작"을 반복해 엔진 멈춤 빈도를 잰다 (Claude, 임시 탐침).
// 사용: QUALITY=basic RUNS=15 [MEM_URL=https://.../] [HARNESS_CDP_URL=http://127.0.0.1:9222] node tools/start-fresh-loop.mjs
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {writeFileSync,mkdirSync} from 'node:fs';
import {installLoadingMute} from './loading-harness.mjs';
const {chromium}=createRequire(resolve('../rpg-web/package.json'))('playwright-core');
const quality=process.env.QUALITY??'basic',runs=Number(process.env.RUNS??15),url=process.env.MEM_URL??'http://127.0.0.1:8821/dbzrpg/';
const out=resolve(process.env.MEM_OUT??'local/feedback/freshloop-'+quality);
mkdirSync(out,{recursive:true});
const browser=await chromium.connectOverCDP(process.env.HARNESS_CDP_URL??'http://127.0.0.1:9222');
const result={quality,runs:[],errors:[]};
const save=()=>writeFileSync(out+'/timeline.json',JSON.stringify(result,null,1));
function hooks(){
 const OW=Worker;globalThis.__workers=[];globalThis.__wmsg=[];
 const note=(dir,i,d)=>{try{const c=d&&typeof d==='object'?(d.cmd??d.type??Object.keys(d).slice(0,3).join(',')):typeof d;globalThis.__wmsg.push([Math.round(performance.now()),dir,i,String(c).slice(0,40)]);if(globalThis.__wmsg.length>4000)globalThis.__wmsg.splice(0,1000);}catch{}};
 globalThis.Worker=function(u,o){const w=new OW(u,o);const i=globalThis.__workers.length;globalThis.__workers.push([Math.round(performance.now()),String(u).slice(-50)]);
  const pm=w.postMessage.bind(w);w.postMessage=(d,t)=>{note('>',i,d);return pm(d,t);};w.addEventListener('message',e=>note('<',i,e.data));w.addEventListener('error',e=>note('!',i,{cmd:'error:'+(e.message??'')}));return w;};
 globalThis.Worker.prototype=OW.prototype;
 const M=WebAssembly.Memory;globalThis.__mems=[];const W=function(d){const m=new M(d);globalThis.__mems.push(m);return m;};W.prototype=M.prototype;WebAssembly.Memory=W;
}
for(let i=0;i<runs;i++){
 const context=await browser.newContext({viewport:{width:1280,height:1050},deviceScaleFactor:1,serviceWorkers:'block'});
 const page=await context.newPage();const errs=[];page.on('pageerror',e=>errs.push(String(e.stack).slice(0,300)));
 const run={i};
 try{
  if(i===0){await page.goto('chrome://version');if(!(await page.locator('#command_line').textContent()).includes('--mute-audio'))throw Error('음소거 인자 없음');}
  await context.addInitScript(installLoadingMute);await context.addInitScript(hooks);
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
  await page.evaluate(async quality=>{
   const root=await navigator.storage.getDirectory(),file=document.querySelector('#qa7-seed').files[0];
   const w=await(await root.getFileHandle('audit.mkxpz',{create:true})).createWritable();await file.stream().pipeTo(w);
   const db=await new Promise((res,rej)=>{const r=indexedDB.open('dbzrpg-web-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});
   await new Promise((res,rej)=>{const t=db.transaction('files','readwrite');const s=t.objectStore('files');s.put({name:'audit.mkxpz',size:file.size,backend:'opfs',label:'멈춤 계측'},'active');s.put(quality,'text-quality');t.oncomplete=res;t.onerror=()=>rej(t.error);});db.close();
  },quality);
  await page.reload({waitUntil:'domcontentloaded'});
  const tm=Date.now();
  await page.waitForFunction(()=>{const s=document.querySelector('#start');return s&&!s.disabled&&!s.closest('[hidden]');},null,{timeout:300000});
  run.migrate=(Date.now()-tm)/1000;
  await page.bringToFront();const t0=Date.now();await page.click('#start');
  let ok=false,last='';
  while(Date.now()-t0<60000){
   const log=await page.evaluate(()=>document.querySelector('#diagnostic-log')?.value??'');
   const cur=log.split('\n').filter(l=>!l.startsWith('[이전 실행]')&&!l.includes('warning:'));
   if(cur.some(l=>l.includes('Screen layout ready'))){ok=true;break;}
   last=cur.slice(-6).map(l=>l.slice(0,160)).join('\n');
   await page.waitForTimeout(500);
  }
  run.ok=ok;run.t=(Date.now()-t0)/1000;
  const info=await page.evaluate(()=>({workers:globalThis.__workers,mb:Math.round(Math.max(0,...globalThis.__mems.map(m=>m.buffer.byteLength))/1048576),msgs:globalThis.__wmsg.slice(-80)}));
  run.workers=info.workers.length;run.mb=info.mb;
  if(!ok){run.last=last;run.workerList=info.workers;run.msgs=info.msgs;await page.screenshot({path:out+`/hang-${i}.png`});
   run.responsive=await Promise.race([page.evaluate(()=>1),new Promise(r=>setTimeout(()=>r(0),3000))]);
   const files=await page.evaluate(async()=>{const r=await navigator.storage.getDirectory();const a=[];for await(const [n,h] of r.entries())a.push(n+(h.kind==='file'?':'+(await h.getFile()).size:'/'));return a;});run.opfs=files;}
  run.errs=errs;
  console.log(i,ok?'OK':'HANG',run.t.toFixed(1)+'s','migrate='+run.migrate.toFixed(1)+'s','workers='+run.workers,run.mb+'MB',ok?'':'\n'+last);
 }catch(e){run.error=String(e.stack).slice(0,400);console.log(i,'ERROR',run.error);}
 result.runs.push(run);save();
 await context.close().catch(()=>{});
}
result.done=true;save();
const hangs=result.runs.filter(r=>r.ok===false).length;
console.log('done runs='+result.runs.length,'hangs='+hangs);
await browser.close();
