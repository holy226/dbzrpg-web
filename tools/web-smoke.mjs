// 빌드한 웹판(app/dist)을 독립 Chrome에서 한 번 실행해 이어하기까지 화면과 로그를 남긴다. 게임 자료는 local 밖으로 나가지 않는다.
// 사용: node tools/web-smoke.mjs <이름> [버튼 횟수]
// STALL=once: 첫 시작에서 엔진 스레드를 묶어 멈추게 한 뒤 다시 시작을 확인한다.
// STALL=twice: 첫 시작은 짝이 안 맞는 엔진(local/native/engine-new)으로 오류를 내고, 다음 시작은 스레드를 묶는다.
// PLAY=pause: 일시정지 20초와 그 뒤 20초 동안 안내가 잘못 뜨지 않는지 본다.
// PLAY=audio|slow|hang|lost: 필드까지 간 뒤 소리 장치 정지/22초 묶음/계속 묶음/그래픽 끊김을 일으켜 플레이 중 멈춤 안내를 확인한다.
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
const stall=process.env.STALL,play=process.env.PLAY;let visits=0;
const server=createServer((request,response)=>{
 const path=decodeURIComponent(new URL(request.url,'http://x').pathname);let file=join(dist,path.slice(prefix.length)||'index.html');
 if(!path.startsWith(prefix)||!resolve(file).startsWith(dist)||!existsSync(file)||statSync(file).isDirectory()){response.writeHead(404).end();return;}
 // 세 번째 방문이 첫 시작이다(시험 자료 넣기, 글자 설정 이전 뒤 새로 열기).
 if(file.endsWith('index.html'))visits++;
 if(stall==='twice'&&visits===3&&file.endsWith('.wasm'))file=resolve('local/native/engine-new/mkxp-z_libretro.wasm');
 if(play&&play!=='audio'&&/mkxp-z_libretro.*\.js$/.test(file)){
  // 신호를 받으면 실행기 스레드를 모두 묶는다.
  response.writeHead(200,{'Content-Type':'text/javascript','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'}).end("if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){const all=[],get=OffscreenCanvas.prototype.getContext;OffscreenCanvas.prototype.getContext=function(...a){const c=get.apply(this,a);if(c)all.push(c);return c;};new BroadcastChannel('smoke-hang').onmessage=({data})=>{if(data==='lost'){for(const c of all)c.getExtension('WEBGL_lose_context')?.loseContext();return;}Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,"+(play==='slow'?22000:'Infinity')+");};}\n"+readFileSync(file,'utf8'));return;
 }
 if(stall&&visits===(stall==='twice'?4:3)&&/mkxp-z_libretro.*\.js$/.test(file)){
  const text=readFileSync(file,'utf8'),hung=text.replace('try{invokeEntryPoint(msgData','try{Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0);invokeEntryPoint(msgData');
  if(hung===text)throw Error('스레드 묶을 자리를 찾지 못함');
  response.writeHead(200,{'Content-Type':'text/javascript','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'}).end(hung);return;
 }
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
 // 아이폰처럼 사용자 동작 전에는 소리 장치가 다시 켜지지 않게 막을 수 있다.
 if(play==='audio')await context.addInitScript(()=>{const Native=AudioContext,all=globalThis.__audio=[];globalThis.AudioContext=class extends Native{constructor(...a){super(...a);all.push(this);}resume(){return globalThis.__block?new Promise(()=>{}):super.resume();}};});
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
 if(stall){
  const from=Date.now();result.steps=[];const mark=s=>result.steps.push(`${Math.round((Date.now()-from)/1000)}초 ${s}`);
  page.on('crash',()=>console.log(`${Math.round((Date.now()-from)/1000)}초 페이지 죽음`));
 const trace=process.env.TRACE&&setInterval(async()=>{console.log(Math.round((Date.now()-from)/1000)+'초 방문'+visits+' '+await Promise.race([page.evaluate(()=>document.querySelector('#status').textContent+' | '+document.querySelector('#diagnostic-log').value.split('\n').slice(-2).join(' / ').slice(0,260)+' | '+JSON.stringify({...sessionStorage})),new Promise(r=>setTimeout(()=>r('무응답'),3000))]).catch(e=>e.message.slice(0,120)));},4000);
 await page.locator('#restart-overlay').waitFor({state:'visible',timeout:60000});mark('다시 열림, 누르기 안내');
  await page.screenshot({path:join(out,'restart.png')});await page.locator('#restart-overlay').click();mark('화면 누름');
  if(stall==='twice'){await page.waitForFunction(()=>document.querySelector('#diagnostics').open,null,{timeout:100000});mark('두 번째 멈춤, 기록 열림');
   result.overlay=await page.locator('#restart-overlay').isVisible();result.status=await page.locator('#status').textContent();await page.screenshot({path:join(out,'log.png')});result.started='확인 안 함';}
 }
 for(const from=Date.now();Date.now()-from<60000&&!result.started;await page.waitForTimeout(500))result.started=(await read()).includes('Screen layout ready');
 if(stall){result.retryCount=await page.evaluate(()=>sessionStorage.getItem('dbzrpg-start-retry'));}
 await page.waitForTimeout(3500);
 for(let i=1;i<=+presses&&stall!=='twice';i++){
  await page.keyboard.down('z');await page.waitForTimeout(150);await page.keyboard.up('z');await page.waitForTimeout(1700);
  await page.locator('#canvas').screenshot({path:join(out,String(i).padStart(2,'0')+'.png')});
 }
 if(play){
  const from=Date.now(),steps=result.steps=[],mark=s=>steps.push(`${Math.round((Date.now()-from)/1000)}초 ${s}`),title=()=>page.locator('#freeze-title').textContent();
  result.before=(await read()).includes('플레이 멈춤');
  if(play==='audio'){result.audio=await page.evaluate(async()=>{globalThis.__block=true;for(const c of __audio)await c.suspend();return __audio.map(c=>c.state);});}
  if(play==='hang'||play==='slow')await page.evaluate(()=>new BroadcastChannel('smoke-hang').postMessage(1));
  if(play==='lost')await page.evaluate(()=>new BroadcastChannel('smoke-hang').postMessage('lost'));
  if(play==='pause'){
   await page.locator('#pause').click();await page.waitForTimeout(20000);await page.locator('#resume').click();await page.waitForTimeout(20000);
   result.frozen=(await read()).includes('플레이 멈춤')||await page.locator('#freeze-overlay').isVisible();result.fps=(await page.locator('#diagnostic-performance').textContent()).slice(0,60);mark('측정 끝');
  }else if(play==='audio'){
   // PC 크롬에서 소리 장치가 멈춰도 게임이 도는지 본다. 안내가 뜨면 되살리기까지 확인한다.
   const fps=()=>page.locator('#diagnostic-performance').textContent().then(t=>t.slice(0,60));
   await page.waitForTimeout(5000);result.fps=[await fps()];await page.keyboard.down('ArrowDown');await page.waitForTimeout(20000);await page.keyboard.up('ArrowDown');
   result.fps.push(await fps());result.state=await page.evaluate(()=>__audio.map(c=>c.state));result.frozen=await page.locator('#freeze-overlay').isVisible();mark('측정 끝');
  }else{
  await page.locator('#freeze-overlay').waitFor({state:'visible',timeout:40000});mark('안내: '+await title());await page.screenshot({path:join(out,'freeze.png')});
  if(play==='slow'){await page.locator('#freeze-overlay').waitFor({state:'hidden',timeout:15000});mark('안내 저절로 사라짐');await page.keyboard.press('x');}
  else{
   if(play==='hang'){await page.locator('#freeze-continue').click();await page.locator('#freeze-reopen').waitFor({state:'visible',timeout:15000});mark('안내: '+await title());await page.screenshot({path:join(out,'freeze2.png')});}
   await page.locator('#freeze-reopen').click();await page.locator('#restart-overlay').waitFor({state:'visible',timeout:40000});mark('다시 열림');
   await page.locator('#restart-overlay').click();await page.waitForFunction(()=>{const t=document.querySelector('#diagnostic-log').value;return t.split('\n').some(l=>!l.startsWith('[이전 실행]')&&l.includes('Screen layout ready'));},null,{timeout:60000});mark('게임 다시 시작됨');await page.waitForTimeout(3000);
  }}
 }
 // 필드 메뉴와 카드가 올라올 때까지 기다린 마지막 화면.
 if(stall!=='twice'){await page.waitForTimeout(5000);await page.locator('#canvas').screenshot({path:join(out,'last.png')});}
 await read();
}catch(error){result.errors.push(error.stack);process.exitCode=1;}
finally{
 writeFileSync(join(out,'diagnostic.txt'),log);result.seconds=Math.round((Date.now()-t0)/1000);console.log(JSON.stringify(result));
 await browser.close();server.close();
}
