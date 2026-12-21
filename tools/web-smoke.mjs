// 빌드한 웹판(app/dist)을 독립 Chrome에서 한 번 실행해 이어하기까지 화면과 로그를 남긴다. 게임 자료는 local 밖으로 나가지 않는다.
// 사용: node tools/web-smoke.mjs <이름> [버튼 횟수]
// STALL=once: 첫 시작에서 엔진 스레드를 묶어 멈추게 한 뒤 다시 시작을 확인한다.
// STALL=crash: 첫 시작만 스택을 40%로 줄여 엔진이 실제 스택 넘침으로 죽게 한다.
// STALL=twice: 첫 시작은 짝이 안 맞는 엔진(local/native/engine-new)으로 오류를 내고, 다음 시작은 스레드를 묶는다.
// IMPORT=파일: 첫 화면에서 그 파일 하나를 골라 가져온 뒤 시작한다.
// MUTED_BOOT=1: 다른 앱이 소리를 쓰는 아이폰처럼 소리 장치가 끝까지 켜지지 않는 상태로 시작한다.
// STACK=퍼센트: 엔진 스레드의 호출 스택을 그만큼만 남기고 시작한다. 아이폰은 PC보다 한도가 좁다. 첫 화면이나 오류까지만 본다.
// PLAY=keys: 화면 버튼 전부와, 손 뗀 신호를 놓친 버튼이 닿는지 본다. mailbox: 엔진 우편함 알림을 잃게 한다. nokeys: 키를 모두 버린다.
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
 if(['keys','mailbox','nokeys'].includes(play)&&/mkxp-z_libretro.*\.js$/.test(file)){
  let text=readFileSync(file,'utf8');
  for(const [a,b]of [['var keyEventHandlerFunc=e=>{','var keyEventHandlerFunc=e=>{globalThis.__sent=(globalThis.__sent??0)+1;if(globalThis.__dropKeys)return;'],['wait.value.then(checkMailbox);','wait.value.then(()=>{if(globalThis.__deaf)return;checkMailbox()});']]){
   if(text.split(a).length!==2)throw Error('시험용 자리를 찾지 못함: '+a);text=text.replace(a,b);}
  response.writeHead(200,{'Content-Type':'text/javascript','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'}).end("if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope)new BroadcastChannel('smoke-deaf').onmessage=()=>{globalThis.__deaf=true;};\n"+text);return;
 }
 if(play&&play!=='audio'&&/mkxp-z_libretro.*\.js$/.test(file)){
  // 신호를 받으면 실행기 스레드를 모두 묶는다.
  response.writeHead(200,{'Content-Type':'text/javascript','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'}).end("if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){const all=[],get=OffscreenCanvas.prototype.getContext;OffscreenCanvas.prototype.getContext=function(...a){const c=get.apply(this,a);if(c)all.push(c);return c;};new BroadcastChannel('smoke-hang').onmessage=({data})=>{if(data==='lost'){for(const c of all)c.getExtension('WEBGL_lose_context')?.loseContext();return;}Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,"+(play==='slow'?22000:'Infinity')+");};}\n"+readFileSync(file,'utf8'));return;
 }
 const stack=stall==='crash'&&visits===3?40:+process.env.STACK;
 if(stack&&/mkxp-z_libretro.*\.js$/.test(file)){
  let text=readFileSync(file,'utf8').replace('.slice(0,1500)','.split("\\n").filter(l=>l.includes("wasm-function")).map(l=>l.replace(/.*function/,"")).reduce((o,l)=>{const p=o.at(-1);p&&p[0]===l?p[1]++:o.push([l,1]);return o;},[]).map(x=>x.join("x")).join(" ").slice(0,9000)');
  for(const [a,b]of [['try{invokeEntryPoint(msgData.start_routine,msgData.arg)}','try{__burn(()=>invokeEntryPoint(msgData.start_routine,msgData.arg))}'],['try{func();maybeExit()}','try{__burn(func);maybeExit()}']]){if(text.split(a).length!==2)throw Error('시험용 자리를 찾지 못함: '+a);text=text.replace(a,()=>b);}
  // 매번 남은 깊이를 재고, 정한 비율만 남을 때까지 내려간 자리에서 엔진을 부른다.
  response.writeHead(200,{'Content-Type':'text/javascript','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'}).end(`Error.stackTraceLimit=${+process.env.FRAMES||10};var __down=(n,f)=>n>0?[__down(n-1,f)][0]:f(),__burn=f=>{if(typeof WorkerGlobalScope==='undefined')return f();let lo=0,hi=0;if(!globalThis.__max){const fits=n=>{try{__down(n,()=>0);return true;}catch{return false;}};hi=1000;while(fits(hi))hi*=2;lo=hi/2;while(hi-lo>50){const m=(lo+hi)>>1;fits(m)?lo=m:hi=m;}globalThis.__max=lo;}return __down(Math.floor(globalThis.__max*(1-${stack}/100)),f);};\n`+text);return;
 }
 if(stall&&stall!=='crash'&&visits===(stall==='twice'?4:3)&&/mkxp-z_libretro.*\.js$/.test(file)){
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
const main=async()=>{try{
 const context=await browser.newContext({viewport:{width:1280,height:1050},serviceWorkers:'block'});
 await context.addInitScript(installLoadingMute);
 // 아이폰처럼 사용자 동작 전에는 소리 장치가 다시 켜지지 않게 막을 수 있다.
 if(play==='audio'||process.env.MUTED_BOOT)await context.addInitScript(boot=>{globalThis.__block=boot;const Native=AudioContext,all=globalThis.__audio=[];globalThis.AudioContext=class extends Native{constructor(...a){super(...a);all.push(this);if(boot)super.suspend();}resume(){return globalThis.__block?new Promise(()=>{}):super.resume();}};},!!process.env.MUTED_BOOT);
 const page=await context.newPage();page.on('pageerror',e=>result.errors.push(e.message));
 const cdp=await context.newCDPSession(page);
 await page.goto(origin+prefix);await page.locator('#bundle').waitFor({state:'attached'});
 await cdp.send('Storage.overrideQuotaForOrigin',{origin,quotaSize:4*1024**3});
 await page.evaluate(()=>{const i=document.createElement('input');i.type='file';i.id='smoke-seed';document.body.append(i);});
 if(process.env.IMPORT){
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:join(out,'setup.png')});
  await page.setInputFiles('#bundle',resolve('local/native/DBZ-RPG-KR.zip'));await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('가져오기 실패'),null,{timeout:30000});result.wrong=await page.locator('#status').textContent();
  await page.setViewportSize({width:1280,height:1050});
  await page.setInputFiles("#bundle",resolve(process.env.IMPORT));
 }else{
 await page.setInputFiles('#smoke-seed',resolve('../rpg-web/local/runner/aeth/aetherion.mkxpz'));
 await page.evaluate(async saves=>{
  const root=await navigator.storage.getDirectory(),file=document.querySelector('#smoke-seed').files[0];
  const put=async(dir,name,body)=>{const w=await(await dir.getFileHandle(name,{create:true})).createWritable();await w.write(body);await w.close();};
  const w=await(await root.getFileHandle('smoke.mkxpz',{create:true})).createWritable();await file.stream().pipeTo(w);
  for(const [path,data]of Object.entries(saves)){let d=root;const parts=path.split('/'),name=parts.pop();for(const part of parts)d=await d.getDirectoryHandle(part,{create:true});await put(d,name,Uint8Array.from(atob(data),c=>c.charCodeAt(0)));}
  const db=await new Promise((res,rej)=>{const r=indexedDB.open('dbzrpg-web-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});
  await new Promise((res,rej)=>{const t=db.transaction('files','readwrite');t.objectStore('files').put({name:'smoke.mkxpz',size:file.size,backend:'opfs',label:'실행 확인'},'active');t.oncomplete=res;t.onerror=()=>rej(t.error);});db.close();
 },JSON.parse(readFileSync(resolve('local/feedback/qa14/fixture/saves.json'),'utf8')));
 await page.reload({waitUntil:'domcontentloaded'});}
 await page.waitForFunction(()=>{const s=document.querySelector('#start');return s&&!s.disabled&&!s.closest('[hidden]');},null,{timeout:120000});
 result.ready=Math.round((Date.now()-t0)/1000);
 const read=async()=>log=await page.locator('#diagnostic-log').inputValue();
 await page.click('#start');
 if(process.env.STACK){
  for(const from=Date.now();Date.now()-from<45000;await page.waitForTimeout(400)){await read();if(/단계\] 게임 화면 시작|worker sent an error|out of bounds/.test(log))break;}
  result.started=log.includes('게임 화면 시작');await page.waitForTimeout(500);await read();
  result.last=log.split('\n').filter(l=>/web-patch\] (Method|Screen)|error stack|sent an error/.test(l)).slice(-5).map(l=>l.slice(26,1500));return;
 }
 if(stall){
  const from=Date.now();result.steps=[];const mark=s=>result.steps.push(`${Math.round((Date.now()-from)/1000)}초 ${s}`);
  page.on('crash',()=>console.log(`${Math.round((Date.now()-from)/1000)}초 페이지 죽음`));
 const trace=process.env.TRACE&&setInterval(async()=>{console.log(Math.round((Date.now()-from)/1000)+'초 방문'+visits+' '+await Promise.race([page.evaluate(()=>document.querySelector('#status').textContent+' | '+document.querySelector('#diagnostic-log').value.split('\n').slice(-2).join(' / ').slice(0,260)+' | '+JSON.stringify({...sessionStorage})),new Promise(r=>setTimeout(()=>r('무응답'),3000))]).catch(e=>e.message.slice(0,120)));},4000);
 if(stall==='crash'){await page.setViewportSize({width:390,height:740});await page.locator('#loading-text').filter({hasText:'엔진 오류'}).waitFor({timeout:20000});await page.screenshot({path:join(out,'crash.png')});}
 await page.locator('#restart-overlay').waitFor({state:'visible',timeout:60000});mark('다시 열림, 누르기 안내');
  await page.screenshot({path:join(out,'restart.png')});await page.locator('#restart-overlay').click();mark('화면 누름');
  if(stall==='twice'){await page.waitForFunction(()=>document.querySelector('#diagnostics').open,null,{timeout:100000});mark('두 번째 멈춤, 기록 열림');
   result.overlay=await page.locator('#restart-overlay').isVisible();result.status=await page.locator('#status').textContent();await page.screenshot({path:join(out,'log.png')});result.started='확인 안 함';}
 }
 if(process.env.LOADING){
  // 폰 크기에서 켜지는 동안의 표시를 1초마다 적고, 첫 화면에서 사라지는지 본다.
  await page.setViewportSize({width:390,height:740});const from=Date.now(),seen=result.loading=[];
  while(Date.now()-from<60000){await page.waitForTimeout(1000);const box=page.locator('#loading');if(!await box.isVisible()){result.hiddenAt=Math.round((Date.now()-from)/1000);break;}
   const text=(await page.locator('#loading-text').textContent());if(seen.at(-1)?.split('…')[0]!==text.split('…')[0]){seen.push(text);await page.screenshot({path:join(out,'loading-'+seen.length+'.png')});}}
  await page.screenshot({path:join(out,'loading-end.png')});await page.setViewportSize({width:1280,height:1050});
 }
 for(const from=Date.now();Date.now()-from<60000&&!result.started;await page.waitForTimeout(500)){result.started=(await read()).includes('Screen layout ready');writeFileSync(join(out,'diagnostic.txt'),log);}
 if(stall){result.retryCount=await page.evaluate(()=>sessionStorage.getItem('dbzrpg-start-retry'));}
 if(process.env.MUTED_BOOT)result.audio=await page.evaluate(()=>__audio.map(c=>c.state));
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
  if(['keys','mailbox','nokeys'].includes(play)){
   const tap=(control,options={})=>page.evaluate(async([control,{id=100+Math.random()*1e6|0,primary=true,lose=false}])=>{
    const el=document.querySelector(`[data-control="${control}"]`),r=el.getBoundingClientRect(),init={pointerId:id,pointerType:'touch',isPrimary:primary,bubbles:true,cancelable:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2};
    // 만들어 낸 이벤트에는 실제 손가락이 없어 붙잡기가 거절된다.
    Element.prototype.setPointerCapture=()=>{};
    const before=globalThis.__sent??0;el.dispatchEvent(new PointerEvent('pointerdown',init));await new Promise(r=>setTimeout(r,120));if(!lose)el.dispatchEvent(new PointerEvent('pointerup',init));await new Promise(r=>setTimeout(r,250));return (globalThis.__sent??0)-before;
   },[control,options]);
   const lost=async()=>(await read()).split('\n').filter(l=>l.includes('[입력 끊김]')).map(l=>l.slice(26,80));
   if(play==='keys'){
    result.sent={};for(const c of ['up','down','left','right','y','z','l','r','fast','menu','cancel','confirm','select','start']){let n=0;for(let i=0;i<4;i++)n+=await tap(c);result.sent[c]=n;await page.waitForTimeout(700);}
    result.lost=await lost();
    await tap('confirm',{lose:true,id:7});result.stuck=await tap('confirm',{primary:false});result.unstuck=await tap('confirm');mark('측정 끝');
   }else{
    if(play==='mailbox')await page.evaluate(()=>new BroadcastChannel('smoke-deaf').postMessage(1));else await page.evaluate(()=>{globalThis.__dropKeys=true;});
    for(let i=0;i<30&&!await page.locator('#freeze-overlay').isVisible();i++){await tap(i%2?'left':'right');if(i%6===5)steps.push(`${i+1}번 누름: ${(await page.locator('#diagnostic-performance').textContent()).slice(0,8)} ${JSON.stringify(await lost())}`);if(play==='mailbox'&&(await lost()).some(l=>l.includes('다시 닿')))break;}
    result.lost=await lost();result.frozen=await page.locator('#freeze-overlay').isVisible();if(result.frozen){result.title=await title();await page.screenshot({path:join(out,'input.png')});
     await page.evaluate(()=>{globalThis.__dropKeys=false;});await page.locator('#freeze-continue').click();await tap('left');await tap('right');await page.waitForTimeout(500);result.after=await lost();}
    mark('끝');
   }
  }else if(play==='pause'){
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
}};
await main();
