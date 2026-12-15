// 공유 무음 Chrome의 독립 context에서 실제 게임 오디오와 복구 안내를 검증한다.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdirSync,writeFileSync,appendFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {chromium}=createRequire(resolve('../rpg-web/package.json'))('playwright-core');
const out=resolve('local/feedback/qa6');mkdirSync(out,{recursive:true});
const browser=await chromium.connectOverCDP(process.env.HARNESS_CDP_URL??'http://127.0.0.1:9222');
let context;const results=[],errors=[];
try{
 context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await context.newPage();await page.goto('chrome://version');
 const command=await page.locator('#command_line').textContent();assert(command.includes('--mute-audio'));writeFileSync(out+'/chrome-command.txt',command);
 await context.addInitScript(()=>{
  const q=globalThis.__qa6={contexts:[],mode:'normal',events:[],gamepad:false,blockEngine:false};
  const C=AudioContext;
  window.AudioContext=new Proxy(C,{construct(t,a,n){
   const c=Reflect.construct(t,a,n),resume=c.resume.bind(c);
   c.resume=()=>{
    const engine=new Error().stack.includes('blob:');
    q.events.push({event:'resume',state:c.state,gesture:navigator.userActivation.isActive,mode:q.mode,engine});
    // 실행기의 프레임별 자동 재개가 앱의 입력 복구 시험을 대신 통과시키지 못하게 한다.
    if(engine&&q.blockEngine)return Promise.resolve();
    if(q.mode==='blocked')return Promise.reject(Error('시험용 제스처 거절'));
    if(q.mode==='pending')return new Promise(()=>{});return resume();
   };
   c.addEventListener('statechange',()=>q.events.push({event:'statechange',state:c.state,time:c.currentTime}));q.contexts.push(c);return c;
  }});
  navigator.getGamepads=()=>q.gamepad?[{mapping:'standard',buttons:Array.from({length:16},(_,i)=>({pressed:i===0,value:i===0?1:0,touched:i===0})),axes:[0,0]}]:[];
 });
 page.on('pageerror',e=>errors.push(e.stack));page.on('console',m=>appendFileSync(out+'/console.jsonl',JSON.stringify({type:m.type(),text:m.text()})+'\n'));
 const cdp=await context.newCDPSession(page);await cdp.send('Storage.overrideQuotaForOrigin',{origin:'http://127.0.0.1:8827',quotaSize:4*1024**3});
 await page.goto('http://127.0.0.1:8827/dbzrpg/');
 await page.waitForFunction(()=>document.querySelector('#offline')?.textContent==='오프라인 준비 완료',null,{timeout:120000});
 await page.locator('#setup details').evaluate(e=>e.open=true);
 const {root}=await cdp.send('DOM.getDocument');const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'#bundle'});
 await cdp.send('DOM.setFileInputFiles',{nodeId,files:['D:/격신프리저2/rpg-web/local/runner/aeth/aetherion.mkxpz']});
 await page.waitForFunction(()=>{const b=document.querySelector('#start');return b&&!b.disabled&&!b.closest('[hidden]');},null,{timeout:300000});
 await page.click('#start');await page.waitForFunction(()=>__qa6.contexts.some(c=>c.state==='running'),null,{timeout:120000});
 // 초기화 완료 뒤 프레임과 실제 오디오 노드가 준비될 시간을 준다.
 await page.waitForFunction(()=>document.querySelector('#diagnostic-log')?.value.includes('Screen layout ready'),null,{timeout:60000});
 await page.waitForTimeout(3000);
 const initial=await page.evaluate(()=>({count:__qa6.contexts.length,states:__qa6.contexts.map(c=>c.state),phase:document.querySelector('#runner-phase').textContent,log:document.querySelector('#diagnostic-log').value}));writeFileSync(out+'/initial.json',JSON.stringify(initial,null,2));
 const measure=async(name)=>{
  await page.waitForFunction(()=>__qa6.contexts.every(c=>c.state==='running'),null,{timeout:10000});
  const before=await page.evaluate(()=>__qa6.contexts.map(c=>c.currentTime));await page.waitForTimeout(250);
  const after=await page.evaluate(()=>__qa6.contexts.map(c=>({state:c.state,time:c.currentTime})));
  assert(after.every((c,i)=>c.state==='running'&&c.time>before[i]),name);results.push({name,before,after});
 };
 await measure('실행기 최초 오디오');
 // 추적 설치 후 두 번째 실제 컨텍스트도 함께 재개해야 한다.
 await page.evaluate(()=>{const c=new AudioContext();const o=c.createOscillator(),g=c.createGain();g.gain.value=0;o.connect(g).connect(c.destination);o.start();});await measure('복수 컨텍스트');
 const suspend=async()=>{
  await page.evaluate(async()=>{__qa6.mode='blocked';__qa6.blockEngine=true;await Promise.all(__qa6.contexts.map(c=>c.suspend()));});
  await page.waitForTimeout(100);
 };
 for(const event of ['visibilitychange','pageshow','focus']){
  await suspend();await page.evaluate(event=>{__qa6.mode='normal';(event==='visibilitychange'?document:window).dispatchEvent(new Event(event));},event);await measure(event+' 자동 복구');
 }
 // 실제 숨김 속성 + lifecycle 이벤트 순서를 모사한다. 운영체제 앱 전환은 아니다.
 await page.evaluate(async()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('pagehide'));await Promise.all(__qa6.contexts.map(c=>c.suspend()));});
 assert((await page.evaluate(()=>__qa6.contexts.map(c=>c.state))).every(s=>s==='suspended'));
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});window.dispatchEvent(new Event('pageshow'));document.dispatchEvent(new Event('visibilitychange'));});await measure('hidden→visible/pagehide→pageshow');
 // 일시정지 관리 창을 닫고 입력 경로를 검사한다.
 if(await page.locator('#overlay').isVisible())await page.click('#resume');
 for(const input of ['pointerdown','keydown','gamepad']){
  await suspend();await page.evaluate(()=>{__qa6.mode='normal';});
  if(input==='pointerdown')await page.locator('[data-control="fast"]').tap();
  if(input==='keydown')await page.keyboard.press('Shift');
  if(input==='gamepad')await page.evaluate(()=>{__qa6.gamepad=true;});
  await measure(input+' 복구');await page.evaluate(()=>{__qa6.gamepad=false;});await page.waitForTimeout(80);
 }
 await suspend();await page.waitForFunction(()=>!document.querySelector('#audio-recovery').hidden);await page.screenshot({path:out+'/hint-portrait.png'});
 assert(await page.locator('#audio-retry').isVisible());
 await page.setViewportSize({width:844,height:390});await page.screenshot({path:out+'/hint-landscape.png'});
 const bounds=await page.locator('#audio-retry').boundingBox();assert(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=844&&bounds.y+bounds.height<=390);
 await page.evaluate(()=>{__qa6.mode='normal';});await page.click('#audio-retry');await measure('소리 켜기 탭');await page.waitForFunction(()=>document.querySelector('#audio-recovery').hidden);
 // 미완료 resume도 다음 제스처를 막으면 안 된다.
 await suspend();await page.evaluate(()=>{__qa6.mode='pending';window.dispatchEvent(new Event('focus'));});await page.waitForFunction(()=>!document.querySelector('#audio-recovery').hidden);
 await page.evaluate(()=>{__qa6.mode='normal';});await page.keyboard.press('Shift');await measure('미완료 후 다음 키 입력');
 await page.click('#sound');await page.waitForFunction(()=>__qa6.contexts.every(c=>c.state==='suspended'));
 await page.keyboard.press('Shift');await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await page.waitForTimeout(900);
 assert((await page.evaluate(()=>__qa6.contexts.map(c=>c.state))).every(s=>s==='suspended'));assert(await page.locator('#audio-recovery').isHidden());results.push({name:'음소거 유지',passed:true});
 await page.click('#sound');await measure('음소거 해제');await page.screenshot({path:out+'/recovered.png'});
 writeFileSync(out+'/events.json',JSON.stringify(await page.evaluate(()=>__qa6.events),null,2));assert.deepEqual(errors,[]);
 writeFileSync(out+'/browser-result.json',JSON.stringify({passed:true,results,errors,initial},null,2));
 console.log(JSON.stringify({passed:true,cases:results.length,contexts:initial.count}));
} catch(e){writeFileSync(out+'/browser-failure.txt',e.stack);throw e;}
finally{if(context)await context.close();await browser.close();}
