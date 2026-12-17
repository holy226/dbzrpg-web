// 공유 무음 Chrome의 독립 context만 사용하고 실제 코어 증거를 local에 기록한다.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFileSync,writeFileSync,appendFileSync,mkdirSync} from 'node:fs';
import {installLoadingMute} from './loading-harness.mjs';
const {chromium}=createRequire(resolve('../rpg-web/package.json'))('playwright-core');
const out=resolve('local/feedback/qa13/'+(process.env.QA13_MODE??'after')),fixture=resolve('local/feedback/qa13/fixture'),result={shots:[],errors:[]};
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
  Object.defineProperty(HTMLTextAreaElement.prototype,'value',{...d,set(v){d.set.call(this,v);if(this.id==='diagnostic-log')for(const line of v.split('\n'))if((/\[(SA_|QA7_|QA12_|QA13_|WP_)/.test(line)||line.includes('WASM'))&&!seen.has(line)){seen.add(line);output(line);}}});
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
 const generated=await page.evaluate(async()=>{
  const root=await navigator.storage.getDirectory();
  const db=await new Promise(resolve=>{const r=indexedDB.open('dbzrpg-web-v1');r.onsuccess=()=>resolve(r.result);});
  const record=await new Promise(resolve=>{const r=db.transaction('files').objectStore('files').get('active');r.onsuccess=()=>resolve(r.result);});db.close();
  const file=await(await root.getFileHandle(record.name)).getFile(),tail=new DataView(await file.slice(-22).arrayBuffer());
  const central=new Uint8Array(await file.slice(tail.getUint32(16,true),tail.getUint32(16,true)+tail.getUint32(12,true)).arrayBuffer());
  const files={};let p=0;
  while(p<central.length){
   const v=new DataView(central.buffer,p),n=v.getUint16(28,true),extra=v.getUint16(30,true),comment=v.getUint16(32,true),name=new TextDecoder().decode(central.slice(p+46,p+46+n));
   if(name==='mkxp.json'||name==='Hires/Graphics/Pictures/カード関係.png'||name==='Web/card_art.rb'){
    const offset=v.getUint32(42,true),local=new DataView(await file.slice(offset,offset+30).arrayBuffer()),start=offset+30+local.getUint16(26,true)+local.getUint16(28,true);
    const blob=file.slice(start,start+v.getUint32(24,true));
    files[name]=name.endsWith('.png')?await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(blob);}):await blob.text();
   }p+=46+n+extra+comment;
  }return {record,files};
 });
 if(!generated.files['Web/card_art.rb'])throw Error('카드 패치 이전 누락');
 writeFileSync(out+'/generated-sheet.png',Buffer.from(generated.files['Hires/Graphics/Pictures/カード関係.png'],'base64'));
 delete generated.files['Hires/Graphics/Pictures/カード関係.png'];writeFileSync(out+'/migration.json',JSON.stringify(generated,null,2));
 const hashes=()=>page.evaluate(async()=>{
  const root=await navigator.storage.getDirectory(),result={};
  async function walk(d,p){for await(const[n,h]of d.entries()){if(h.kind==='directory')await walk(h,p+n+'/');else{const b=await(await h.getFile()).arrayBuffer();result[p+n]=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),b=>b.toString(16).padStart(2,'0')).join('');}}}
  await walk(await root.getDirectoryHandle('saves'),'saves/');return result;
 });
 result.savesBefore=await hashes();
 await page.bringToFront();await page.click('#start');
 const seen=new Set(),start=Date.now();
 while(Date.now()-start<900000){
  const diagnostic=await page.locator('#diagnostic-log').inputValue();
  writeFileSync(out+'/diagnostic.txt',diagnostic);
  const combined=log+'\n'+diagnostic;
  if(/memory access out of bounds/i.test(combined))throw Error('WASM OOB');
  if(combined.includes('Game threw an exception'))throw Error('실제 코어 Ruby 예외 발생');
  for(const match of combined.matchAll(/\[SA_READY\]\s+([\w-]+)/g)){
   const tag=match[1];if(seen.has(tag))continue;seen.add(tag);
   const canvas=page.locator('#canvas');writeFileSync(out+'/'+tag+'.png',Buffer.from(await canvas.evaluate(c=>c.toDataURL('image/png').split(',')[1]),'base64'));
   result.shots.push({tag,canvas:await canvas.evaluate(c=>({width:c.width,height:c.height}))});
   console.log('캡처',tag);
   await page.keyboard.down('z');await page.waitForTimeout(150);await page.keyboard.up('z');
  }
  if(combined.includes('[SA_DONE]')){result.done=true;break;}
  if(result.errors.length)throw Error(result.errors.join('\n'));
  await page.waitForTimeout(300);
 }
 result.coreTests=[...log.matchAll(/\[QA12_TEST\] (PASS|FAIL) ([^\n]+)/g)].map(m=>({status:m[1],detail:m[2]}));
 result.selectionTests=[...log.matchAll(/\[QA13_TEST\] (PASS|FAIL) ([^\n]+)/g)].map(m=>({status:m[1],detail:m[2]}));
 if(process.env.QA13_MODE!=='before' && (result.selectionTests.length<9 || result.selectionTests.some(t=>t.status==='FAIL')))throw Error('선택 조판 코어 시험 실패 또는 누락');
 if(result.coreTests.length<12||result.coreTests.some(t=>t.status==='FAIL'))throw Error('코어 조판 시험 실패 또는 누락');
 if(!result.done)throw Error('QA7 완료 대기 초과');
 result.savesAfter=await hashes();result.savesUnchanged=JSON.stringify(result.savesBefore)===JSON.stringify(result.savesAfter);
 if(!result.savesUnchanged)throw Error('시험 세이브 해시가 달라졌습니다.');
}catch(e){result.errors.push(e.stack);process.exitCode=1;await page.screenshot({path:out+'/failure.png'}).catch(()=>{});}
finally{
 writeFileSync(out+'/console.txt',log);writeFileSync(out+'/result.json',JSON.stringify(result,null,2));
 await context.close();await browser.close();
}
