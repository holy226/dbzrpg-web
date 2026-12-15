// 기존 공유 Chrome에는 연결만 하고 자기 context만 닫는다. 모든 출력은 local/에 둔다.
import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync,appendFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {installLoadingMute} from './loading-harness.mjs';
const variant=process.argv[2],run=process.argv[3]??variant;
if(!['B2','T1','A1','TA1','final'].includes(variant)||!/^[\w-]+$/.test(run))throw Error('잘못된 측정 이름');
const base=resolve('local/feedback/lane-perf'),out=resolve(base,run);
if(existsSync(out))throw Error('기존 결과는 덮어쓰지 않습니다.');mkdirSync(out,{recursive:true});
const pkg=['app/node_modules/playwright-core/index.mjs','../rpg-web/node_modules/playwright-core/index.mjs'].map(p=>resolve(p)).find(existsSync);
const {chromium}=await import(pathToFileURL(pkg).href);
const js=readdirSync('app/dist/assets').find(n=>/^index-.*\.js$/.test(n));
let source=readFileSync('app/dist/assets/'+js,'utf8');
if(source.split('await this.instance.start(),').length!==2)throw Error('실행기 노출 위치 변경');
source=source.replace('await this.instance.start(),','await this.instance.start(),window.perfRunner=this,');
const browser=await chromium.connectOverCDP(process.env.HARNESS_CDP_URL??'http://127.0.0.1:9222');
const context=await browser.newContext({viewport:{width:640,height:900},serviceWorkers:'block'});
await context.addInitScript(installLoadingMute);
await context.route('**/assets/'+js,r=>r.fulfill({body:source,contentType:'text/javascript'}));
const page=await context.newPage();
const result={variant,run,browser:browser.version(),frames:[],ops:[],errors:[],samples:{},started:Date.now()};
let state='';const seen=new Set();
function ingest(t){
 for(const line of t.split('\n')){
  const match=line.match(/\[WP_FRAME\]\t(\d+)\t([\d.]+)\t(\w+)/);if(match){state=match[3];result.frames.push({at:Date.now(),frames:+match[1],ms:+match[2],scene:state});}
  const op=line.match(/\[WP_OP\]\t(\w+)\t(\w+)\t(\d+)\t([\d.]+)\t([\d.]+)/);if(op)result.ops.push({at:Date.now(),scene:op[1],op:op[2],count:+op[3],ms:+op[4],maxMs:+op[5]});
 }
}
page.on('console',m=>appendFileSync(out+'/console.txt',Date.now()+' '+m.text()+'\n'));
page.on('pageerror',e=>result.errors.push(e.stack));
const log=()=>page.locator('#diagnostic-log').inputValue();
async function until(fn,label,ms=150000){const start=Date.now();while(true){const text=await log();for(const line of text.split('\n'))if(!seen.has(line)){seen.add(line);ingest(line);appendFileSync(out+'/runner-stream.txt',line+'\n');}if(await fn())return;if(Date.now()-start>ms)throw Error(label+' 시간 초과: '+text.slice(-4000));await page.waitForTimeout(250);}}
async function press(b){await page.evaluate(b=>window.perfRunner.input(b,true),b);await page.waitForTimeout(700);await page.evaluate(b=>window.perfRunner.input(b,false),b);await page.waitForTimeout(500);}
async function streamFixture(name){return page.evaluate(async variant=>{
 const root=await navigator.storage.getDirectory(),db=await new Promise((ok,no)=>{const q=indexedDB.open('dbzrpg-web-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('files');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);});
 let record=await new Promise(ok=>{const q=db.transaction('files').objectStore('files').get('active');q.onsuccess=()=>ok(q.result);});
 const response=await fetch('__perf/'+variant+'.mkxpz');if(!response.ok)throw Error('fixture 읽기 실패');const size=+response.headers.get('Content-Length');
 const name=record?.name??'perf-game.mkxpz',handle=await root.getFileHandle(name,{create:true});await response.body.pipeTo(await handle.createWritable());
 await new Promise((ok,no)=>{const t=db.transaction('files','readwrite');t.objectStore('files').put({name,size,backend:'opfs',label:'로컬 성능 fixture'},'active');t.oncomplete=ok;t.onerror=()=>no(t.error);});db.close();return {name,size};
 },name);}
async function sample(scene){
 const start=Date.now(),before=result.frames.length;
 await until(()=>result.frames.slice(before).filter(f=>f.scene===scene).length>=4,scene+' 4구간',45000);
 const frames=result.frames.slice(before).filter(f=>f.scene===scene).slice(1);
 result.samples[scene]={frames,fps:frames.reduce((n,f)=>n+f.frames,0)*1000/frames.reduce((n,f)=>n+f.ms,0),start,end:Date.now()};
 await page.locator('#canvas').screenshot({path:out+'/'+scene+'.png'});
 console.log(run,scene,result.samples[scene].fps);
}
try{
 await page.goto('http://127.0.0.1:8814/dbzrpg/');
 result.fixture=await streamFixture(variant);await page.reload();
 await until(()=>page.locator('#start').isEnabled(),'자동 이전 완료');
 // 이전 자체는 제품 경로로 검사한 뒤, 실험 배율과 계측 플래그만 원래 fixture로 복구한다.
 result.fixture=await streamFixture(variant);
 await page.locator('#start').click();await until(()=>page.evaluate(()=>!!window.perfRunner),'실행기 준비');
 let skipAt=Date.now();await until(async()=>{if(state==='Scene_Title')return true;if(Date.now()-skipAt>15000){await press('a');skipAt=Date.now();}return false;},'타이틀');await sample('Scene_Title');
 await press('a');await until(()=>state==='Scene_Map','첫 대사');await sample('Scene_Map');
 let command=readFileSync('../rpg-web/local/feedback/phase7/battle-command.rb','utf8');
 if(command.split('phase7_loader.read_save_data(file)').length!==2)throw Error('저장 계측 위치 변경');
 command=command.replace('phase7_loader.read_save_data(file)',"perf_load_started = Time.now.to_f * 1000.0\n  phase7_loader.read_save_data(file)\n  puts ['[PERF_LOAD_SAVE]', Time.now.to_f * 1000.0 - perf_load_started].join(\"\\t\")");
 const save=readFileSync('../rpg-web/local/feedback/phase7/phase7-battle-save.rvdata');
 await page.evaluate(({command,save})=>{
  const fs=window.perfRunner.instance.getEmscriptenFS(),dir='/nostalgist/persistent/saves/mkxp-z/mkxp-z/mkxp-z/Saves/DBZRPG-KO-Web-v1-';
  fs.writeFile(dir+'/phase7-battle-save.rvdata',new Uint8Array(save));fs.writeFile(dir+'/perf-command.rb',new TextEncoder().encode(command));
 },{command,save:Array.from(save)});
 await until(async()=>{const text=await log();if(text.includes('[PERF_COMMAND_ERROR]'))throw Error(text.slice(-4000));return text.includes('[phase7-battle-ready]');},'연습 전투 준비');
 await sample('Scene_Db_Battle');
 await page.locator('#pause').click();await page.locator('#open-diagnostics').click();
 result.diagnostics=await page.locator('#diagnostic-performance').textContent();await page.screenshot({path:out+'/diagnostics.png'});
 // 실제 UI의 동의/거절/다음 실행 예약을 합성 저성능 로그로 재현한다. 게임 실측과 구분한다.
 await page.locator('#close-diagnostics').click();await page.locator('#resume').click();
 await page.evaluate(()=>{const m=window.perfRunner.instance.getEmscripten().Module;for(let i=0;i<11;i++)m.print('[WP_FRAME]\t30\t2000\tScene_Map');});
 await page.waitForTimeout(200);
 result.suggestionVisible=await page.locator('#performance-suggestion').isVisible();
 if(result.suggestionVisible){await page.locator('#performance-accept').click();await page.waitForTimeout(200);result.reserved=await page.locator('#text-quality').inputValue();result.canvasAfterReserve=await page.locator('#canvas').evaluate(c=>[c.width,c.height]);}
 result.audio=await page.evaluate(()=>globalThis.__lpMute);result.status='complete';
}catch(e){result.status='failed';result.errors.push(e.stack);await page.screenshot({path:out+'/failure.png'}).catch(()=>{});console.error(e.stack);process.exitCode=1;}
finally{writeFileSync(out+'/runner-log.txt',await log().catch(String));result.ended=Date.now();await context.close();result.contextClosed=true;await browser.close();result.cdpDisconnected=!browser.isConnected();writeFileSync(out+'/measure.json',JSON.stringify(result,null,2));}
