// 실행: python tools/serve-loading.py 후 node tools/measure-loading.mjs --auto --out local/feedback/lane-loading/run-name
// 대용량 CDP 업로드·Chrome spawn 제한을 피하는 OPFS 스트리밍 시험이며 가져오기 기능 시험이 아니다.
import {appendFileSync,createReadStream,existsSync,mkdirSync,readFileSync,realpathSync,statSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname,isAbsolute,relative,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {classifyMovementSegment,injectLoadingRunner,installLoadingMute,parseLoadingEvent} from './loading-harness.mjs';

const workspace=resolve(dirname(fileURLToPath(import.meta.url)),'..'),local=resolve(workspace,'local'),base=resolve(local,'feedback/lane-loading');
const sha256=data=>createHash('sha256').update(data).digest('hex');
function within(root,path){const rel=relative(root,path);return rel!==''&&rel!=='..'&&!rel.startsWith('../')&&!rel.startsWith('..\\')&&!isAbsolute(rel);}
function localPath(input){
 const path=resolve(workspace,input);
 if(!within(local,path))throw Error('입력·출력 경로는 이 작업 폴더의 local/ 아래여야 합니다.');
 let parent=path;while(!existsSync(parent))parent=dirname(parent);
 if(!within(realpathSync(local),realpathSync(parent))&&realpathSync(parent)!==realpathSync(local))throw Error('local/ 밖으로 연결되는 경로는 사용할 수 없습니다.');
 return path;
}
function options(args){
 const values={out:null,kind:'dist',source:resolve(workspace,'app/dist/runner/mkxp-z_libretro.js'),fixture:localPath('local/feedback/lane-loading/fixture.mkxpz'),timeoutMs:300000};
 for(let i=0;i<args.length;i++){
  const [key,...rest]=args[i].split('='),inline=rest.length?rest.join('='):undefined;
  if(key==='--auto')continue;
  if(key==='--help'){console.log('사용법: node tools/measure-loading.mjs --auto --out local/feedback/lane-loading/<name> [--fixture=<local fixture.mkxpz>] [--baseline[=<local runner.js>]|--cache-source=<local candidate.mjs>] [--timeout-ms=300000]');return null;}
  if(key==='--baseline'){
   if(values.kind!=='dist')throw Error('실행기 옵션은 하나만 선택하세요.');
   values.kind='baseline';values.source=localPath(inline??(args[i+1]&&!args[i+1].startsWith('--')?args[++i]:'local/feedback/lane-loading/baseline-runner.js'));continue;
  }
  if(!['--out','--cache-source','--fixture','--timeout-ms'].includes(key))throw Error('알 수 없는 옵션: '+key);
  const value=inline??args[++i];if(!value||value.startsWith('--'))throw Error('옵션 값이 필요합니다: '+key);
  if(key==='--out')values.out=localPath(value);
  if(key==='--fixture')values.fixture=localPath(value);
  if(key==='--cache-source'){
   if(values.kind!=='dist')throw Error('실행기 옵션은 하나만 선택하세요.');values.kind='candidate';values.source=localPath(value);
  }
  if(key==='--timeout-ms'){values.timeoutMs=Number(value);if(!Number.isSafeInteger(values.timeoutMs)||values.timeoutMs<=0)throw Error('제한 시간은 양의 정수 밀리초여야 합니다.');}
 }
 if(!values.out||!within(base,values.out))throw Error('--out local/feedback/lane-loading/<name>을 지정하세요.');
 if(existsSync(values.out))throw Error('기존 측정 경로는 덮어쓰지 않습니다: '+values.out);
 return values;
}
async function fileHash(path){const hash=createHash('sha256');for await(const chunk of createReadStream(path))hash.update(chunk);return hash.digest('hex');}
async function playwright(){
 // 설치된 패키지만 읽는다. 이 worktree의 app/node_modules는 원본 저장소 junction이다.
 const candidates=[resolve(workspace,'node_modules/playwright-core/index.mjs'),resolve(workspace,'app/node_modules/playwright-core/index.mjs'),resolve(workspace,'../rpg-web/node_modules/playwright-core/index.mjs')];
 const path=candidates.find(existsSync);if(!path)throw Error('설치된 playwright-core를 찾을 수 없습니다. npm install은 실행하지 않습니다.');
 return import(pathToFileURL(path).href);
}
async function timed(promise,ms,label){
 let timer;
 try{return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label+' 시간 초과')),ms);})]);}
 finally{clearTimeout(timer);}
}

async function main(config){
 mkdirSync(dirname(config.out),{recursive:true});localPath(config.out);mkdirSync(config.out);
 const name=relative(base,config.out),consoleFile=resolve(config.out,'console.txt'),fixture=config.fixture,savesPath=localPath(resolve(dirname(fixture),'saves.json'));
 const measure={name,startedAt:Date.now(),status:'preparing',importMethod:'HTTP fixture → OPFS 직접 스트리밍; 가져오기 기능 시험 아님',serviceWorkers:'block',clockOffset:null,events:[],eventsDropped:0,errors:[],actions:[],segments:[],workers:[],artifactErrors:[],audio:{mode:'context zero-gain output; decode unchanged'},source:{kind:config.kind,path:relative(workspace,config.source)}};
 let browser,context,page,lastFrame,lastReady,finished=false,previousPages=[],lastState;
 const assertRunning=()=>{if(finished)throw Error('측정이 종료되었습니다.');};
 const artifact=(file,data)=>writeFileSync(resolve(config.out,file),data);
 const persist=()=>artifact('measure.json',JSON.stringify(measure,null,2));
 artifact('console.txt','');persist();
 function note(text){appendFileSync(consoleFile,Date.now()+' [harness] '+text+'\n');console.log(text);}
 async function collect(tag){
  if(page&&!page.isClosed()){
   try{await page.screenshot({path:resolve(config.out,tag+'.png'),timeout:10000});}catch(error){measure.artifactErrors.push({time:Date.now(),kind:'screenshot',tag,error:error.message});}
   measure.workers=await Promise.all(page.workers().map(async(worker,i)=>{
    try{return {i,url:worker.url(),io:await timed(worker.evaluate(()=>globalThis.__lpIO),3000,'worker')};}
    catch(error){return {i,url:worker.url(),error:error.message};}
   }));
   measure.audio.frames=await Promise.all(page.frames().map(async(frame,i)=>{
    try{return {i,evidence:await timed(frame.evaluate(()=>globalThis.__lpMute??null),3000,'mute evidence')};}
    catch(error){return {i,error:error.message};}
   }));
   try{artifact('runner-log.txt',await page.locator('#diagnostic-log').inputValue({timeout:3000}));}catch(error){measure.artifactErrors.push({time:Date.now(),kind:'diagnostic-log',error:error.message});}
  }
  measure.lastFrame=lastFrame;measure.lastReady=lastReady;measure.updatedAt=Date.now();persist();
  artifact('measure-'+tag+'.json',JSON.stringify(measure,null,2));
 }
 async function until(check,label,timeout=120000){
  const started=Date.now();while(!check()){
   if(finished)throw Error('측정이 종료되었습니다.');
   if(Date.now()-started>timeout)throw Error('상태 대기 시간 초과: '+label);
   await page.waitForTimeout(50);
  }
 }
 async function press(key,holdMs=120){
  if(finished)throw Error('측정이 종료되었습니다.');
  measure.actions.push({time:Date.now(),key,holdMs,releaseWaitMs:160});
  await page.keyboard.down(key);await page.waitForTimeout(holdMs);await page.keyboard.up(key);await page.waitForTimeout(160);
 }
 async function selectTarget(){
  // 프레임 속도에 따라 이동 칸 수가 달라지므로 매 입력 후 실제 커서 위치를 다시 본다.
  for(let attempt=0;attempt<=20;attempt++){
   if(lastFrame?.scene!=='Scene_Map'||lastFrame.win!==2||!Number.isFinite(lastFrame.x)||!Number.isFinite(lastFrame.y))throw Error('목적지 선택 상태가 아닙니다: '+JSON.stringify(lastFrame));
   if(lastFrame.x===17&&lastFrame.y===17)return;
   if(attempt===20)break;
   const key=lastFrame.x<17?'ArrowRight':lastFrame.x>17?'ArrowLeft':lastFrame.y<17?'ArrowDown':'ArrowUp';
   await press(key,30);
  }
  throw Error('20회 보정 후에도 목적지 (17,17)에 도달하지 못했습니다: '+JSON.stringify(lastFrame));
 }
 async function segment(value,tag){measure.segments.push(value);await collect(tag);note('구간 완료 '+JSON.stringify(value));}
 async function scenario(){
  await until(()=>lastFrame?.scene==='Scene_Title'&&lastFrame.map===0,'title');
  await until(()=>lastReady?.scene==='Scene_Title','title-ready');await page.waitForTimeout(500);
  await page.screenshot({path:resolve(config.out,'title.png')});
  const titleStart=Date.now();await press('z');await until(()=>lastReady?.scene==='Scene_File','save slots');
  const saveStart=Date.now();await press('z');await until(()=>lastReady?.scene==='Scene_Story_So_Far','story');
  const storyReady=lastReady.time;
  while(lastFrame?.scene!=='Scene_Map'||lastFrame.map!==1){
   await press('z');await page.waitForTimeout(300);if(Date.now()-saveStart>120000)throw Error('필드 도착 시간 초과');
  }
  await until(()=>lastReady?.scene==='Scene_Map'&&lastReady.time>=storyReady,'field-ready');
  await segment({name:'title-to-field',start:titleStart,end:lastReady.time,saveStart,storyReady},'field');
  await page.waitForTimeout(800);await press('ArrowDown');await page.waitForTimeout(250);
  const menuStart=Date.now();await press('z');await until(()=>lastFrame?.win===4,'field menu');
  await segment({name:'field-menu',start:menuStart,end:lastFrame.time},'field-menu');await page.waitForTimeout(300);
  const statusStart=Date.now();await press('z');await until(()=>lastReady?.scene==='Scene_Db_Status','status menu');
  await segment({name:'status-menu',start:statusStart,end:lastReady.time},'status');
  await press('x');await until(()=>lastReady?.scene==='Scene_Map'&&lastReady.time>statusStart,'return field');await page.waitForTimeout(500);
  await press('x');await until(()=>lastFrame?.win===0,'close menu');await press('ArrowUp');await page.waitForTimeout(200);
  await press('z');await until(()=>lastFrame?.win===1,'card menu');await press('z');await until(()=>lastFrame?.win===2,'select card');
  await selectTarget();
  await page.screenshot({path:resolve(config.out,'destination.png')});
  const moveStart=Date.now();await press('z');await until(()=>classifyMovementSegment(lastFrame)!==null,'move complete',30000);
  await segment({name:classifyMovementSegment(lastFrame),scene:lastFrame.scene,start:moveStart,end:lastFrame.time},'moved');await page.waitForTimeout(300);
 }
 async function run(){
  measure.fixture={path:relative(workspace,fixture),size:statSync(fixture).size,sha256:await fileHash(fixture)};assertRunning();
  let source;
  if(config.kind==='candidate'){
   const candidate=await import(pathToFileURL(config.source).href);assertRunning();
   if(typeof candidate.patchOpfsReadCache!=='function')throw Error('캐시 후보는 patchOpfsReadCache를 내보내야 합니다.');
   source=candidate.patchOpfsReadCache(readFileSync(resolve(workspace,'app/public/runner/mkxp-z_libretro.js'),'utf8'));
   measure.source.candidateSha256=sha256(readFileSync(config.source));
  }else source=readFileSync(config.source,'utf8');
  measure.source.sha256=sha256(source);source=injectLoadingRunner(source);measure.source.instrumentedSha256=sha256(source);artifact('runner-instrumented.js',source);
  const rawSaves=readFileSync(savesPath),saves=JSON.parse(rawSaves.toString('utf8'));measure.saves={sha256:sha256(rawSaves),changes:['각 새 컨텍스트의 WebSettings.ini op_cut=1']};
  let settings=0;
  for(const path of Object.keys(saves)){
   if(!/^saves\/mkxp-z\/(?:[\w.-]+\/)*(?:Save[^/]*\.rvdata|WebSettings\.ini|[^/]*\.(?:ini|cfg))$/i.test(path)||path.split('/').some(part=>part==='..'||part==='.'||part===''))throw Error('허용하지 않는 세이브 경로: '+path);
   if(path.endsWith('WebSettings.ini')){
    const ini=Buffer.from(saves[path],'base64').toString('utf8');if(!/^op_cut=[^\r\n]*/m.test(ini))throw Error('WebSettings.ini에 op_cut 설정이 없습니다.');
    saves[path]=Buffer.from(ini.replace(/^op_cut=[^\r\n]*/m,'op_cut=1')).toString('base64');settings++;
   }
  }
  if(!settings)throw Error('고정 세이브에 WebSettings.ini가 없습니다.');
  const {chromium}=await playwright();assertRunning();browser=await chromium.connectOverCDP(process.env.HARNESS_CDP_URL??'http://127.0.0.1:9222');
  if(finished){await browser.close();assertRunning();}
  measure.browser=browser.version();previousPages=browser.contexts().flatMap(ctx=>ctx.pages()).map(old=>({page:old,url:old.url()}));measure.existingTabs={before:previousPages.length};
  try{
   const cdp=await browser.newBrowserCDPSession();try{const result=await cdp.send('Browser.getBrowserCommandLine');measure.audio.browserMuteFlag=result.arguments.includes('--mute-audio');}finally{await cdp.detach();}
  }catch(error){measure.audio.browserMuteFlag=null;measure.audio.flagEvidenceError=error.message;}
  context=await browser.newContext({viewport:{width:640,height:800},serviceWorkers:'block'});
  if(finished){await context.close();assertRunning();}
  await context.addInitScript(installLoadingMute);
  await context.route('**/runner/mkxp-z_libretro.js*',route=>route.fulfill({body:source,contentType:'text/javascript',headers:{'cross-origin-embedder-policy':'require-corp','cache-control':'no-store'}}));
  page=await context.newPage();page.setDefaultTimeout(30000);
  page.on('console',message=>{
   const received=Date.now(),raw=message.text();appendFileSync(consoleFile,received+' ['+message.type()+'] '+raw+'\n');
   for(const line of raw.split(/\r?\n/)){
    const parsed=parseLoadingEvent(line,received,measure.clockOffset);if(!parsed)continue;
    measure.clockOffset=parsed.clockOffset;if(measure.events.length<200000)measure.events.push(parsed.event);else measure.eventsDropped++;
    if(parsed.frame){lastFrame=parsed.frame;const state=JSON.stringify({...lastFrame,time:0});if(state!==lastState){lastState=state;note('상태 '+JSON.stringify(lastFrame));}}
    if(parsed.ready){lastReady=parsed.ready;note('준비 '+JSON.stringify(lastReady));}
   }
  });
  page.on('pageerror',error=>{measure.errors.push({time:Date.now(),message:error.message,stack:error.stack});note('페이지 오류 '+error.message);});
  page.on('crash',()=>{measure.errors.push({time:Date.now(),message:'페이지 crash'});});
  const response=await page.goto('http://127.0.0.1:8802/dbzrpg/',{waitUntil:'load'});
  if(!response?.ok()||response.headers()['cross-origin-opener-policy']!=='same-origin'||response.headers()['cross-origin-embedder-policy']!=='require-corp')throw Error('8802 측정 서버의 격리 응답 헤더를 확인하세요.');
  await page.locator('#bundle').waitFor({state:'attached'});
  measure.audio.initial=await page.evaluate(()=>globalThis.__lpMute);
  if(!measure.audio.initial?.installed)throw Error('시험 컨텍스트 출력 음소거를 설치하지 못했습니다.');
  await page.evaluate(async fixture=>{
   const response=await fetch('__fixture');if(!response.ok||!response.body)throw Error('fixture HTTP 읽기 실패');
   const expected=Number(response.headers.get('Content-Length'));if(!Number.isSafeInteger(expected)||expected<=0)throw Error('fixture Content-Length 누락');
   if(expected!==fixture.size||response.headers.get('X-Loading-Fixture-SHA256')!==fixture.sha256)throw Error('서버 fixture의 크기·SHA256이 선택한 로컬 fixture와 다릅니다.');
   const root=await navigator.storage.getDirectory(),name='game-loading-fixture.mkxpz',handle=await root.getFileHandle(name,{create:true}),writable=await handle.createWritable();
   await response.body.pipeTo(writable);if((await handle.getFile()).size!==expected)throw Error('fixture OPFS 크기 불일치');
   const db=await new Promise((resolve,reject)=>{const request=indexedDB.open('dbzrpg-web-v1',1);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('files'))request.result.createObjectStore('files');};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
   try{await new Promise((resolve,reject)=>{const transaction=db.transaction('files','readwrite');transaction.objectStore('files').put({name,size:expected,backend:'opfs',label:'로컬 로딩 측정 fixture'},'active');transaction.oncomplete=resolve;transaction.onerror=()=>reject(transaction.error);transaction.onabort=()=>reject(transaction.error);});}finally{db.close();}
  },measure.fixture);assertRunning();
  await page.reload();await page.locator('#start').waitFor({state:'visible',timeout:300000});
  await page.evaluate(async files=>{
   const root=await navigator.storage.getDirectory();
   for(const [path,data]of Object.entries(files)){
    const parts=path.split('/'),name=parts.pop();let directory=root;
    for(const part of parts)directory=await directory.getDirectoryHandle(part,{create:true});
    const writable=await(await directory.getFileHandle(name,{create:true})).createWritable();
    await writable.write(Uint8Array.from(atob(data),c=>c.charCodeAt(0)));await writable.close();
   }
  },saves);
  measure.status='running';persist();await page.locator('#start').click();note('게임 측정 시작 '+name);await scenario();
 }
 let failed;
 try{await timed(run(),config.timeoutMs,'전체 측정');measure.status='complete';}
 catch(error){failed=error;measure.status='failed';measure.failure={time:Date.now(),message:error.message,stack:error.stack};note('측정 실패 '+error.message);}
 finally{
  finished=true;measure.endedAt=Date.now();
  await collect(failed?'failure':'final').catch(error=>{measure.artifactErrors.push({time:Date.now(),kind:'collect',error:error.message});persist();});
  if(context)try{await timed(context.close(),10000,'context close');measure.contextClosed=true;}catch(error){measure.artifactErrors.push({time:Date.now(),kind:'context-close',error:error.message});}
  if(browser){
   measure.existingTabs.unchanged=previousPages.filter(old=>!old.page.isClosed()&&old.page.url()===old.url).length;
   // 설치 Playwright의 CDP close는 연결 transport만 닫는다. 브라우저 전체 종료 명령은 보내지 않는다.
   try{await timed(browser.close(),10000,'CDP disconnect');measure.cdpDisconnected=!browser.isConnected();}catch(error){measure.artifactErrors.push({time:Date.now(),kind:'cdp-disconnect',error:error.message});}
  }
  persist();
 }
 if(failed)throw failed;
 note('측정 저장 '+relative(workspace,config.out));
}

try{const config=options(process.argv.slice(2));if(config)await main(config);}
catch(error){console.error(error.message);process.exitCode=1;}
