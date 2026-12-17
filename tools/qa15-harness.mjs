// 공유 무음 Chrome의 독립 context만 사용하고 실제 코어 증거를 local에 기록한다.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFileSync,writeFileSync,appendFileSync,mkdirSync} from 'node:fs';
import {installLoadingMute} from './loading-harness.mjs';
const {chromium}=createRequire(resolve('../rpg-web/package.json'))('playwright-core');
const out=resolve(process.env.QA15_OUT??'local/feedback/qa15'),fixture=resolve(process.env.QA14_FIXTURE??'local/feedback/qa14/fixture'),result={shots:[],errors:[]};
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
  Object.defineProperty(HTMLTextAreaElement.prototype,'value',{...d,set(v){d.set.call(this,v);if(this.id==='diagnostic-log')for(const line of v.split('\n'))if((/\[(SA_|QA7_|QA12_|QA13_|QA14_|TITLE_RETURN|web-patch\] Title|WP_)/.test(line)||line.includes('WASM')||line.includes('exception')||line.includes('ERROR'))&&!seen.has(line)){seen.add(line);output(line);}}});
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
 await cdp.send('DOM.setFileInputFiles',{nodeId,files:[resolve('../rpg-web/local/runner/aeth/aetherion.mkxpz')]});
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

 await page.bringToFront();await page.click('#start');
 const shot=async name=>{writeFileSync(out+'/'+name+'.png',Buffer.from(await page.locator('#canvas').evaluate(c=>c.toDataURL('image/png').split(',')[1]),'base64'));console.log('shot',name);};
 const waitLog=async(re,ms)=>{const t=Date.now();while(Date.now()-t<ms){const d=await page.locator('#diagnostic-log').inputValue().catch(()=>'');if(re.test(d))return d;if(/memory access out of bounds|Game threw an exception/i.test(d))throw Error('core: '+d.slice(-3000));await page.waitForTimeout(500);}throw Error('timeout '+re);};
 await waitLog(/skip opening=false/,600000);result.firstBoot='skip opening=false';
 await page.waitForTimeout(25000);await shot('1-first-boot');
 await page.click('#pause');
 const dialog=page.waitForEvent('dialog');const click=page.click('#return-title');const d=await dialog;result.confirmText=d.message();await d.accept();await click;
 await page.waitForEvent('load',{timeout:60000});result.reloaded=true;
 await page.waitForFunction(()=>{const s=document.querySelector('#start');return s&&!s.disabled&&!s.closest('[hidden]')&&document.querySelector('#status')?.textContent.includes('타이틀 복귀 준비');},null,{timeout:300000});result.readyMessage=true;await page.click('#start');
 await waitLog(/skip opening=true/,600000);result.secondBoot='skip opening=true';
 for(const s of [8,16,24]){await page.waitForTimeout(8000);await shot('2-after-return-'+s+'s');}
 let navAfter=0;page.on('framenavigated',f=>{if(f===page.mainFrame())navAfter++;});
 const tap=async k=>{await page.locator('#canvas').focus();await page.keyboard.down(k);await page.waitForTimeout(150);await page.keyboard.up(k);await page.waitForTimeout(1500);};
 await tap('z');await page.waitForTimeout(3000);await shot('3-load-menu');await tap('z');
 for(const s of [10,20,40]){await page.waitForTimeout(s===10?10000:s===20?10000:20000);await shot('4-loaded-'+s+'s');}
 result.navigationsAfterLoad=navAfter;result.loadLog=(await page.locator('#diagnostic-log').inputValue()).split('\n').filter(l=>/error|exception|WASM|abort|Ruby|ERR/i.test(l)).slice(-15);
 result.titleReturnFlagCleared=await page.evaluate(()=>sessionStorage.getItem('dbzrpg-title-return'));
 result.done=true;
}catch(e){result.errors.push(e.stack);process.exitCode=1;await page.screenshot({path:out+'/failure.png'}).catch(()=>{});}
finally{
 writeFileSync(out+'/console.txt',log);
 await context.close();result.contextClosed=true;await browser.close();result.cdpDisconnected=!browser.isConnected();
 writeFileSync(out+'/result.json',JSON.stringify(result,null,2));
}
