// 화면 순회 증거는 local/에만 저장하고 공유 CDP에는 새 context만 만든다.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,appendFileSync,mkdirSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {installLoadingMute} from './loading-harness.mjs';
const {chromium}=createRequire(resolve('../rpg-web/package.json'))('playwright-core');
const out=resolve(process.env.AUDIT_OUT??'local/feedback/lane-screen-audit'), run=process.env.AUDIT_RUN??'baseline';
mkdirSync(`${out}/${run}`,{recursive:true});
const browser=await chromium.connectOverCDP(process.env.HARNESS_CDP_URL??'http://127.0.0.1:9222');
const context=await browser.newContext({viewport:{width:1280,height:960},deviceScaleFactor:1,serviceWorkers:'block'});
const page=await context.newPage();
const result={run,shots:[],errors:[],browser:browser.version()};
let log='';
page.on('console',m=>{log+=m.text()+'\n';appendFileSync(`${out}/${run}/console-live.txt`,m.text()+'\n');});
page.on('pageerror',e=>result.errors.push(e.stack));
const saveResult=()=>{writeFileSync(`${out}/${run}/console.txt`,log);writeFileSync(`${out}/${run}/result.json`,JSON.stringify(result,null,2));};
try{
 await page.goto('chrome://version');result.chromeCommandLine=await page.locator('#command_line').textContent();
 if(!result.chromeCommandLine.includes('--mute-audio'))throw Error('공유 Chrome 음소거 인자 없음');
 await context.addInitScript(installLoadingMute);
 await context.addInitScript(()=>{
  const d=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value'),seen=new Set(),output=console.log.bind(console);
  Object.defineProperty(HTMLTextAreaElement.prototype,'value',{...d,set(v){d.set.call(this,v);if(this.id==='diagnostic-log')for(const line of v.split('\n'))if(line.includes('[SA_')&&!seen.has(line)){seen.add(line);output(line);}}});
 });
 await context.route('**/*',async route=>{
  if(!['document','script'].includes(route.request().resourceType()))return route.continue();
  const response=await route.fetch();
  await route.fulfill({response,headers:{...response.headers(),'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'}});
 });
 await page.goto(process.env.AUDIT_URL??'http://127.0.0.1:8812/dbzrpg/');
 await page.locator('#bundle').waitFor({state:'attached'});
 // 서버의 파일 선택 API로 읽은 복사본만 OPFS에 기록한다.
 await page.evaluate(()=>{const i=document.createElement('input');i.type='file';i.id='audit-seed';document.body.append(i);});
 const cdp=await context.newCDPSession(page);
 const {root}=await cdp.send('DOM.getDocument');
 const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'#audit-seed'});
 await cdp.send('DOM.setFileInputFiles',{nodeId,files:[`${out}/audit.mkxpz`]});
 await page.evaluate(async saves=>{
  const root=await navigator.storage.getDirectory(),file=document.querySelector('#audit-seed').files[0];
  const w=await(await root.getFileHandle('audit.mkxpz',{create:true})).createWritable();await file.stream().pipeTo(w);
  for(const [path,data] of Object.entries(saves)){let d=root;const parts=path.split('/'),name=parts.pop();for(const part of parts)d=await d.getDirectoryHandle(part,{create:true});const w=await(await d.getFileHandle(name,{create:true})).createWritable();await w.write(Uint8Array.from(atob(data),c=>c.charCodeAt(0)));await w.close();}
  const db=await new Promise((res,rej)=>{const r=indexedDB.open('dbzrpg-web-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});
  await new Promise((res,rej)=>{const t=db.transaction('files','readwrite');t.objectStore('files').put({name:'audit.mkxpz',size:file.size,backend:'opfs',label:'화면 점검 복사본'},'active');t.oncomplete=res;t.onerror=()=>rej(t.error);});db.close();
 },JSON.parse(readFileSync(`${out}/saves.json`,'utf8')));
 console.log('복사본 준비');await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>{const s=document.querySelector('#start');return s&&!s.disabled&&!s.closest('[hidden]');},null,{timeout:300000});
 const saveHashes=()=>page.evaluate(async()=>{const root=await navigator.storage.getDirectory(),files={};async function walk(d,p){for await(const[n,h]of d.entries()){if(h.kind==='directory')await walk(h,p+n+'/');else{const f=await h.getFile();files[p+n]={bytes:f.size,sha256:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('')};}}}await walk(await root.getDirectoryHandle('saves'),'saves/');return files;});
 result.savesBefore=await saveHashes();
 console.log('이전 완료, 시작');await page.bringToFront();await page.click('#start');
 const seen=new Set(),start=Date.now();
 while(Date.now()-start<900000){
  log+='';
  const diagnostic=await page.locator('#diagnostic-log').inputValue();
  writeFileSync(`${out}/${run}/diagnostic.txt`,diagnostic);
  const combined=log+'\n'+diagnostic;
  for(const match of combined.matchAll(/\[SA_READY\]\s+([\w-]+)/g)){
   const tag=match[1];if(seen.has(tag))continue;seen.add(tag);
   const file=`${out}/${run}/${tag}.png`;const buffer=await page.locator('#canvas').screenshot({path:file});
   const canvas=await page.locator('#canvas').evaluate(c=>({width:c.width,height:c.height,rect:c.getBoundingClientRect().toJSON()}));
   result.shots.push({tag,file,canvas,sha256:createHash('sha256').update(buffer).digest('hex')});console.log('캡처',tag);saveResult();
  }
  if(combined.includes('[SA_DONE]')){result.done=true;break;}
  if(/\[SA_ERROR\]/.test(combined))result.sceneErrors=[...new Set([...combined.matchAll(/\[SA_ERROR\][^\n]*/g)].map(m=>m[0]))];
  await page.waitForTimeout(300);
 }
 if(!result.done)throw Error('화면 순회 완료 신호 대기 초과');
 result.savesAfter=await saveHashes();
 result.savesUnchanged=JSON.stringify(result.savesBefore)===JSON.stringify(result.savesAfter);
 if(!result.savesUnchanged)throw Error('화면 점검 중 세이브 변경 감지');
}catch(e){result.errors.push(e.stack);process.exitCode=1;await page.screenshot({path:`${out}/${run}/failure.png`}).catch(()=>{});}
finally{saveResult();await context.close();await browser.close();}
