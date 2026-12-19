// 실제 코어의 WASM 메모리를 0.25초 간격으로 재고 진단 기록 줄과 시간을 맞춘다 (Claude).
// 사용: QUALITY=high|basic MEM_OUT=local/feedback/mem-high [MEM_URL=https://.../] node tools/mem-timeline.mjs
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {installLoadingMute} from './loading-harness.mjs';
const {chromium}=createRequire(resolve('../rpg-web/package.json'))('playwright-core');
const quality=process.env.QUALITY??'high',seconds=Number(process.env.MEM_SECONDS??45);
const out=resolve(process.env.MEM_OUT??'local/feedback/mem-'+quality),fixture=resolve('local/feedback/qa14/fixture');
mkdirSync(out,{recursive:true});
const browser=await chromium.connectOverCDP('http://127.0.0.1:9222');
const context=await browser.newContext({viewport:{width:1280,height:1050},deviceScaleFactor:1,serviceWorkers:'block'});
const page=await context.newPage();const result={quality,samples:[],errors:[]};
page.on('pageerror',e=>result.errors.push(e.stack));
try{
 await page.goto('chrome://version');if(!(await page.locator('#command_line').textContent()).includes('--mute-audio'))throw Error('음소거 인자 없음');
 await context.addInitScript(installLoadingMute);
 await context.addInitScript(()=>{const M=WebAssembly.Memory;globalThis.__mems=[];const W=function(d){const m=new M(d);globalThis.__mems.push(m);return m;};W.prototype=M.prototype;WebAssembly.Memory=W;});
 await context.route('**/*',async route=>{
  if(!['document','script'].includes(route.request().resourceType()))return route.continue();
  const response=await route.fetch();await route.fulfill({response,headers:{...response.headers(),'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'}});
 });
 await page.goto(''+(process.env.MEM_URL??'http://127.0.0.1:8821/dbzrpg/')+'');
 await page.locator('#bundle').waitFor({state:'attached'});
 await page.evaluate(()=>{const i=document.createElement('input');i.type='file';i.id='qa7-seed';document.body.append(i);});
 const cdp=await context.newCDPSession(page),{root}=await cdp.send('DOM.getDocument');
 await cdp.send('Storage.overrideQuotaForOrigin',{origin:new URL(process.env.MEM_URL??'http://127.0.0.1:8821/').origin,quotaSize:4*1024**3});
 const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'#qa7-seed'});
 await cdp.send('DOM.setFileInputFiles',{nodeId,files:[resolve('../rpg-web/local/runner/aeth/aetherion.mkxpz')]});
 await page.evaluate(async([saves,quality])=>{
  const root=await navigator.storage.getDirectory(),file=document.querySelector('#qa7-seed').files[0];
  const w=await(await root.getFileHandle('audit.mkxpz',{create:true})).createWritable();await file.stream().pipeTo(w);
  for(const [path,data]of Object.entries(saves)){let d=root;const parts=path.split('/'),name=parts.pop();for(const part of parts)d=await d.getDirectoryHandle(part,{create:true});const w=await(await d.getFileHandle(name,{create:true})).createWritable();await w.write(Uint8Array.from(atob(data),c=>c.charCodeAt(0)));await w.close();}
  const db=await new Promise((res,rej)=>{const r=indexedDB.open('dbzrpg-web-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});
  await new Promise((res,rej)=>{const t=db.transaction('files','readwrite');const s=t.objectStore('files');s.put({name:'audit.mkxpz',size:file.size,backend:'opfs',label:'메모리 계측'},'active');s.put(quality,'text-quality');t.oncomplete=res;t.onerror=()=>rej(t.error);});db.close();
 },[JSON.parse(readFileSync(fixture+'/saves.json','utf8')),quality]);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>{const s=document.querySelector('#start');return s&&!s.disabled&&!s.closest('[hidden]');},null,{timeout:300000});
 await page.bringToFront();const t0=Date.now();await page.click('#start');
 let seen=0;
 while(Date.now()-t0<seconds*1000){
  const s=await page.evaluate(()=>({mb:Math.round(Math.max(0,...globalThis.__mems.map(m=>m.buffer.byteLength))/1048576),log:document.querySelector('#diagnostic-log')?.value??''}));
  const lines=s.log.split('\n').filter(l=>!l.startsWith('[이전 실행]'));const fresh=lines.slice(seen);seen=lines.length;
  result.samples.push({t:(Date.now()-t0)/1000,mb:s.mb,lines:fresh.filter(l=>!l.includes('[상태]')).map(l=>l.replace(/^\[[^\]]+\] /,'').slice(0,160))});
  await page.waitForTimeout(250);
 }
 writeFileSync(out+'/end.png',Buffer.from(await page.locator('#canvas').evaluate(c=>c.toDataURL('image/png').split(',')[1]),'base64'));
 result.done=true;
}catch(e){result.errors.push(e.stack);process.exitCode=1;}
finally{
 await context.close();await browser.close();
 writeFileSync(out+'/timeline.json',JSON.stringify(result,null,1));
 let last=0;for(const s of result.samples){if(s.mb!==last||s.lines.length){console.log(s.t.toFixed(2)+'s',s.mb+'MB',s.lines.join(' | ').slice(0,300));last=s.mb;}}
 console.log('errors',result.errors.length,result.errors.map(e=>e.slice(0,200)));
}
