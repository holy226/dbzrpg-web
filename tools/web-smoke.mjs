// 빌드한 웹판(app/dist)을 독립 Chrome에서 한 번 실행해 이어하기까지 화면과 로그를 남긴다. 게임 자료는 local 밖으로 나가지 않는다.
// 사용: node tools/web-smoke.mjs <이름> [버튼 횟수]
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {createReadStream,existsSync,mkdirSync,readFileSync,statSync,writeFileSync} from 'node:fs';
import {extname,join,resolve} from 'node:path';
import {installLoadingMute} from './loading-harness.mjs';
const {chromium}=createRequire(resolve('../rpg-web/package.json'))('playwright-core');
const [name='web-smoke',presses='11']=process.argv.slice(2);
const out=resolve('local/native/runs',name),dist=resolve('app/dist'),prefix='/dbzrpg/';
mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.json':'application/json'};
const server=createServer((request,response)=>{
 const path=decodeURIComponent(new URL(request.url,'http://x').pathname),file=join(dist,path.slice(prefix.length)||'index.html');
 if(!path.startsWith(prefix)||!resolve(file).startsWith(dist)||!existsSync(file)||statSync(file).isDirectory()){response.writeHead(404).end();return;}
 response.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'});
 createReadStream(file).pipe(response);
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const origin='http://127.0.0.1:'+server.address().port,t0=Date.now(),result={name,errors:[],started:false};
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,
 args:['--mute-audio','--autoplay-policy=no-user-gesture-required','--use-angle=d3d11','--enable-gpu']});
let log='';
try{
 const context=await browser.newContext({viewport:{width:1280,height:1050},serviceWorkers:'block'});
 await context.addInitScript(installLoadingMute);
 const page=await context.newPage();page.on('pageerror',e=>result.errors.push(e.message));
 const cdp=await context.newCDPSession(page);
 await page.goto(origin+prefix);await page.locator('#bundle').waitFor({state:'attached'});
 await cdp.send('Storage.overrideQuotaForOrigin',{origin,quotaSize:4*1024**3});
 await page.evaluate(()=>{const i=document.createElement('input');i.type='file';i.id='smoke-seed';document.body.append(i);});
 await page.setInputFiles('#smoke-seed',resolve('../rpg-web/local/runner/aeth/aetherion.mkxpz'));
 await page.evaluate(async saves=>{
  const root=await navigator.storage.getDirectory(),file=document.querySelector('#smoke-seed').files[0];
  const put=async(dir,name,body)=>{const w=await(await dir.getFileHandle(name,{create:true})).createWritable();await w.write(body);await w.close();};
  const w=await(await root.getFileHandle('smoke.mkxpz',{create:true})).createWritable();await file.stream().pipeTo(w);
  for(const [path,data]of Object.entries(saves)){let d=root;const parts=path.split('/'),name=parts.pop();for(const part of parts)d=await d.getDirectoryHandle(part,{create:true});await put(d,name,Uint8Array.from(atob(data),c=>c.charCodeAt(0)));}
  const db=await new Promise((res,rej)=>{const r=indexedDB.open('dbzrpg-web-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});
  await new Promise((res,rej)=>{const t=db.transaction('files','readwrite');t.objectStore('files').put({name:'smoke.mkxpz',size:file.size,backend:'opfs',label:'실행 확인'},'active');t.oncomplete=res;t.onerror=()=>rej(t.error);});db.close();
 },JSON.parse(readFileSync(resolve('local/feedback/qa14/fixture/saves.json'),'utf8')));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>{const s=document.querySelector('#start');return s&&!s.disabled&&!s.closest('[hidden]');},null,{timeout:120000});
 result.ready=Math.round((Date.now()-t0)/1000);
 const read=async()=>log=await page.locator('#diagnostic-log').inputValue();
 await page.click('#start');
 for(const from=Date.now();Date.now()-from<60000&&!result.started;await page.waitForTimeout(500))result.started=(await read()).includes('Screen layout ready');
 await page.waitForTimeout(3500);
 for(let i=1;i<=+presses;i++){
  await page.keyboard.down('z');await page.waitForTimeout(150);await page.keyboard.up('z');await page.waitForTimeout(1700);
  await page.locator('#canvas').screenshot({path:join(out,String(i).padStart(2,'0')+'.png')});
 }
 // 필드 메뉴와 카드가 올라올 때까지 기다린 마지막 화면.
 await page.waitForTimeout(5000);await page.locator('#canvas').screenshot({path:join(out,'last.png')});
 await read();
}catch(error){result.errors.push(error.stack);process.exitCode=1;}
finally{
 writeFileSync(join(out,'diagnostic.txt'),log);result.seconds=Math.round((Date.now()-t0)/1000);console.log(JSON.stringify(result));
 await browser.close();server.close();
}
