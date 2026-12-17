// 공유 무음 Chrome의 독립 context만 사용하고 실제 코어 증거를 local에 기록한다.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFileSync,writeFileSync,appendFileSync,mkdirSync} from 'node:fs';
import {installLoadingMute} from './loading-harness.mjs';
const {chromium}=createRequire(resolve('../rpg-web/package.json'))('playwright-core');
const out=resolve(process.env.QA14_OUT??'local/feedback/qa14/after'),fixture=resolve(process.env.QA14_FIXTURE??'local/feedback/qa14/fixture'),result={shots:[],errors:[]};
mkdirSync(out,{recursive:true});
writeFileSync(out+'/console-live.txt','');
const browser=await chromium.connectOverCDP(process.env.HARNESS_CDP_URL??'http://127.0.0.1:9222');
const context=await browser.newContext({viewport:{width:1280,height:1050},deviceScaleFactor:1,serviceWorkers:'block'});
const page=await context.newPage();
let log='';
page.on('console',m=>{log+=m.text()+'\n';appendFileSync(out+'/console-live.txt',m.text()+'\n');});
page.on('pageerror',e=>result.errors.push(e.stack));
try{
 await page.goto('chrome://version');result.chromeCommandLine=await page.locator('#command_line').textContent();
 if(!result.chromeCommandLine.includes('--mute-audio'))throw Error('공유 Chrome 음소거 인자 없음');
 await context.addInitScript(installLoadingMute);
 await context.addInitScript(()=>{
  const d=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value'),seen=new Set(),output=console.log.bind(console);
  Object.defineProperty(HTMLTextAreaElement.prototype,'value',{...d,set(v){d.set.call(this,v);if(this.id==='diagnostic-log')for(const line of v.split('\n'))if((/\[(SA_|QA7_|QA12_|QA13_|QA14_|TITLE_RETURN|WP_)/.test(line)||line.includes('WASM')||line.includes('exception')||line.includes('ERROR'))&&!seen.has(line)){seen.add(line);output(line);}}});
 });
 await context.route('**/*',async route=>{
  if(!['document','script'].includes(route.request().resourceType()))return route.continue();
  const response=await route.fetch();await route.fulfill({response,headers:{...response.headers(),'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'}});
 });
 await page.goto('http://127.0.0.1:8821/dbzrpg/');
 await page.locator('#bundle').waitFor({state:'attached'});
 await page.evaluate(()=>{const i=document.createElement('input');i.type='file';i.id='qa7-seed';document.body.append(i);});
 const cdp=await context.newCDPSession(page),{root}=await cdp.send('DOM.getDocument');
 await cdp.send('Storage.overrideQuotaForOrigin',{origin:'http://127.0.0.1:8821',quotaSize:4*1024**3});
 const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'#qa7-seed'});
 await cdp.send('DOM.setFileInputFiles',{nodeId,files:[fixture+'/audit.mkxpz']});
 await page.evaluate(async saves=>{
  const root=await navigator.storage.getDirectory(),file=document.querySelector('#qa7-seed').files[0];
  const w=await(await root.getFileHandle('audit.mkxpz',{create:true})).createWritable();await file.stream().pipeTo(w);
  for(const [path,data]of Object.entries(saves)){let d=root;const parts=path.split('/'),name=parts.pop();for(const part of parts)d=await d.getDirectoryHandle(part,{create:true});const w=await(await d.getFileHandle(name,{create:true})).createWritable();await w.write(Uint8Array.from(atob(data),c=>c.charCodeAt(0)));await w.close();}
  const db=await new Promise((res,rej)=>{const r=indexedDB.open('dbzrpg-web-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});
  await new Promise((res,rej)=>{const t=db.transaction('files','readwrite');t.objectStore('files').put({name:'audit.mkxpz',size:file.size,backend:'opfs',label:'QA7 계측 복사본'},'active');t.oncomplete=res;t.onerror=()=>rej(t.error);});db.close();
 },JSON.parse(readFileSync(fixture+'/saves.json','utf8')));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>{const s=document.querySelector('#start');return s&&!s.disabled&&!s.closest('[hidden]');},null,{timeout:300000});
 const hashes=()=>page.evaluate(async()=>{
  const root=await navigator.storage.getDirectory(),result={};
  async function walk(d,p){for await(const[n,h]of d.entries()){if(h.kind==='directory')await walk(h,p+n+'/');else if(!n.startsWith('.web-title-')){const b=await(await h.getFile()).arrayBuffer();result[p+n]=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),b=>b.toString(16).padStart(2,'0')).join('');}}}
  await walk(await root.getDirectoryHandle('saves'),'saves/');return result;
 });
 result.savesBefore=await hashes();
 await page.bringToFront();await page.click('#start');
 const seen=new Set(),start=Date.now();
 let navigations=0;page.on('framenavigated',f=>{if(f===page.mainFrame())navigations++;});
 while(Date.now()-start<900000){
  const diagnostic=await page.locator('#diagnostic-log').inputValue();
  writeFileSync(out+'/diagnostic.txt',diagnostic);
  if(/memory access out of bounds|Game threw an exception/i.test(diagnostic))throw Error('Core exception: '+diagnostic.slice(-6000));
  if(await page.locator('#save-status').textContent())throw Error(await page.locator('#save-status').textContent());
  for(const match of diagnostic.matchAll(/\[SA_READY\]\s+([\w-]+)/g)){
   const tag=match[1];if(seen.has(tag))continue;seen.add(tag);
   const canvas=page.locator('#canvas');writeFileSync(out+'/'+tag+'.png',Buffer.from(await canvas.evaluate(c=>c.toDataURL('image/png').split(',')[1]),'base64'));
   result.shots.push({tag,time:Date.now()});console.log('capture',tag);
   if(tag.endsWith('-source')){
    await page.click('#pause');
    if(tag==='field-source'){
     await page.screenshot({path:out+'/pause-menu.png'});
     const dialog=page.waitForEvent('dialog');const click=page.click('#return-title');const d=await dialog;
     result.confirmText=d.message();await d.dismiss();await click;
     if(await page.locator('#overlay').getAttribute('hidden')!==null)throw Error('Cancel closed pause menu');
     result.cancelKeptPaused=true;
    }
    const dialog=page.waitForEvent('dialog');const click=page.click('#return-title');const d=await dialog;await d.accept();await click;
    if(await page.locator('#overlay').getAttribute('hidden')===null)throw Error('Return did not close pause menu');
   }else{
    await page.locator('#canvas').focus();await page.keyboard.down('z');await page.waitForTimeout(150);await page.keyboard.up('z');
   }
  }
  if(diagnostic.includes('[SA_DONE]')){result.done=true;break;}
  if(result.errors.length)throw Error(result.errors.join('\n'));
  await page.waitForTimeout(200);
 }
 if(!result.done)throw Error('Scenario timeout');
 result.navigationsDuringGame=navigations;if(navigations)throw Error('Unexpected page reload');
 result.coreTests=[...(await page.locator('#diagnostic-log').inputValue()).matchAll(/\[QA14_TEST\] (PASS|FAIL) ([^\n]+)/g)].map(m=>({status:m[1],detail:m[2]}));
 if(result.coreTests.length!==Number(process.env.QA14_EXPECTED_TESTS??26)||result.coreTests.some(t=>t.status!=='PASS'))throw Error('Missing core assertions');
 result.savesAfter=await hashes();result.savesUnchanged=JSON.stringify(result.savesBefore)===JSON.stringify(result.savesAfter);
 if(!result.savesUnchanged)throw Error('시험 세이브 해시가 달라졌습니다.');
}catch(e){result.errors.push(e.stack);process.exitCode=1;await page.screenshot({path:out+'/failure.png'}).catch(()=>{});}
finally{
 writeFileSync(out+'/console.txt',log);
 await context.close();result.contextClosed=true;await browser.close();result.cdpDisconnected=!browser.isConnected();
 writeFileSync(out+'/result.json',JSON.stringify(result,null,2));
}
