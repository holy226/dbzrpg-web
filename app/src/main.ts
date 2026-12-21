import {TITLE_RETURN_KEY,confirmTitleReturn,requestTitleReturn,takeTitleReturn} from './title-return';
import {notePlayReopen,takePlayReopen} from './play-watchdog';
import './style.css';
import './flippad.css';
import { activeGame, listSaves, restoreSaves, savePath, kv, put, gameBlob } from './storage';
import {TEXT_QUALITY_KEY,TEXT_SHADOW_KEY,normalizeTextQuality,normalizeTextShadow,readBundleTextQuality,type TextQuality} from './display-profile';
import { GameRunner } from './runner';
import { controls, InputMux, bindControls } from './controls';
import { ZipReader, StoredZipWriter } from './archive';
import {diagnostics} from './diagnostics';
import {recordEnvironment} from './capabilities';
import {setAudioMuted,wakeAudio,onAudioRecovery} from './audio';
import {createAppUpdater} from './app-update';
import {finishGameFileWorker} from './game-file-worker';
import {noteStartStall,startStalls,loadingText,takeStartError,START_ERROR_KEY,clearStartRetry,takeStartRecovered,startRecoveredMessage} from './start-watchdog';

diagnostics.install(window);

// 실행기 WASM 메모리 크기를 상태 줄에 보이기 위해 생성되는 Memory를 기억한다.
{const Orig=WebAssembly.Memory;const mems:WebAssembly.Memory[]=[];
 const Wrapped=function(this:unknown,d:WebAssembly.MemoryDescriptor){const m=new Orig(d);mems.push(m);return m;} as unknown as typeof WebAssembly.Memory;
 Wrapped.prototype=Orig.prototype;(WebAssembly as {Memory:typeof WebAssembly.Memory}).Memory=Wrapped;
 diagnostics.memory=()=>mems.reduce((a,m)=>Math.max(a,m.buffer.byteLength),0);}

const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
$('app').innerHTML=`<main><header><h1>드래곤볼Z RPG</h1><span class="muted" id="offline">준비 중</span></header>
<section class="card" id="setup"><h2>게임 파일 넣기</h2><p id="other-browser" hidden>홈 화면 아이콘으로 하던 게임은 여기서 보이지 않습니다. 파일을 다시 넣지 말고 홈 화면 아이콘으로 여세요.</p>
<p>PC에서 받은 <strong>DBZ-RPG-WEB.zip</strong> 하나만 고르세요. 한 번 넣으면 오프라인으로 플레이할 수 있습니다.</p><label for="bundle">게임 파일 선택</label><input id="bundle" type="file" accept=".zip,.mkxpz,application/zip"><p><small>고르면 바로 넣기 시작합니다. 약 1GB 이상의 여유 공간을 권장합니다. 게임 자료는 제공하지 않습니다.</small></p>
<details><summary>원본과 패치 ZIP 두 개로 넣기</summary><form id="zip-form"><label for="original">① 원본 ZIP</label><input id="original" type="file" accept=".zip" required><label for="patch">② 한국어화 패치 ZIP</label><input id="patch" type="file" accept=".zip" required><label for="password">패치 비밀번호</label><input id="password" type="password" autocomplete="off" required><p><small>비밀번호는 변환에만 사용하며 보관하지 않습니다.</small></p><button class="primary" type="submit">게임 묶음 만들기</button></form></details></section>
<section class="card" id="ready" hidden><h2>플레이할 준비가 됐어요</h2><p id="game-info"></p><button id="start" class="primary" disabled>게임 시작 · 소리 켜기</button><details><summary>게임 파일 다시 넣기</summary><button id="replace">파일 선택 화면 열기</button></details></section>
<aside id="runner-state" role="status" aria-live="polite"><strong id="runner-phase">대기 중</strong><p id="runner-notice" role="alert" hidden></p></aside>
<div id="screen"><canvas id="canvas" width="640" height="480" tabindex="0"></canvas><div id="loading" role="status" hidden><strong id="loading-text"></strong><small id="loading-detail"></small><button id="loading-log" type="button" hidden>기록 보기</button></div></div>
<section id="play"><div id="pad">
<div class="shoulders shoulders-left">${['l','fast'].map(button).join('')}</div><div class="shoulders shoulders-right">${['z','r'].map(button).join('')}</div>
<div class="dpad" role="group" aria-label="방향 패드 · 미끄러뜨려 방향 전환 · 대각선 지원">${['up','left','down','right'].map(button).join('')}<span class="dpad-center" aria-hidden="true">✦</span></div>
<div class="actions" role="group" aria-label="게임 동작">${['menu','y','confirm','cancel'].map(button).join('')}</div>
<button id="pause" class="system-button" aria-label="일시정지 / 저장 관리"><span aria-hidden="true">★</span><small>저장 관리</small></button>
<div class="select-start">${['select','start'].map(button).join('')}</div>
<button id="sound" class="system-button" aria-label="소리 끄기" aria-pressed="false"><span class="checker" aria-hidden="true"></span><small>소리 켜짐</small></button>
</div><span id="gamepad" class="muted"></span></section>
<aside id="performance-suggestion" class="card" hidden role="status"><p>글자 화질을 기본으로 낮출까요?</p><p>느린 화면이 계속되고 있습니다. 변경은 다음 실행부터 적용됩니다.</p><button id="performance-accept">기본으로 예약</button><button id="performance-dismiss">이번 실행은 유지</button><span id="performance-result"></span></aside>
<p id="status" role="status" aria-live="polite"></p>
<details id="diagnostics"><summary>진단 기록 <span id="diagnostic-count"></span></summary><button id="close-diagnostics" type="button">닫기</button><p id="diagnostic-performance">FPS · 프레임 시간: 게임 실행 후 측정</p><p id="diagnostic-phase" role="status"></p><p id="diagnostic-notice" role="alert" hidden></p><p><small>최근 400줄을 이 화면에만 보관합니다. 검은 화면이면 복사해서 전달해 주세요.</small></p><button id="copy-diagnostics" type="button">복사</button><span id="copy-status" role="status"></span><textarea id="diagnostic-log" readonly aria-label="진단 기록 내용" spellcheck="false"></textarea></details>
<details id="help"><summary>오프라인과 저장 안내</summary><p>Safari 공유 → 홈 화면에 추가로 설치하세요. 화면 위의 ‘오프라인 준비 완료’를 확인한 뒤 네트워크를 끄세요. 다시 열 때 게임 시작 버튼을 누르면 소리가 켜집니다.</p><p>게임 안 저장을 사용하세요. 브라우저/앱을 닫고 다시 열어도 저장을 유지합니다. 홈 화면 아이콘 삭제, 사이트 데이터 삭제, 기기 용량 부족 때의 데이터 보존은 보장할 수 없으므로 백업을 내려받으세요.</p><p><a href="./licenses/NOTICE.txt">라이선스 고지</a></p></details>
<section id="app-updates"><p class="muted">현재 버전 <span id="build-version"></span></p><button id="check-update" type="button">새 판 확인 (새로고침)</button><p class="update-message" role="status" aria-live="polite"></p></section></main>
<aside id="audio-recovery" role="status" aria-live="polite" hidden><button id="audio-retry" type="button">소리 켜기 — 탭</button></aside>
<aside id="update-banner" role="status" aria-live="polite" hidden><button id="update-notice" type="button">새 버전 있음 — 탭하면 다시 시작</button></aside>
<button id="restart-overlay" type="button" hidden><strong>화면을 누르면 다시 시작합니다</strong><span id="restart-text">게임이 켜지다 멈춰서 새로 열었습니다. 저장한 게임은 그대로 있습니다.</span></button>
<div id="freeze-overlay" role="alertdialog" aria-labelledby="freeze-title" aria-describedby="freeze-text" hidden><section class="card"><h2 id="freeze-title"></h2><p id="freeze-text"></p><div class="toolbar"><button id="freeze-continue" type="button"></button><button id="freeze-reopen" type="button">게임 다시 열기</button></div></section></div>
<div id="overlay" hidden><section class="card"><h2>일시정지</h2><div class="toolbar"><button id="resume" class="primary">게임 계속</button><button id="return-title">타이틀로 돌아가기</button><button id="export">세이브 내보내기</button><button id="open-diagnostics" aria-expanded="false" aria-controls="diagnostics">진단</button></div><label for="text-quality">글자</label><select id="text-quality" aria-label="글자 품질"><option value="high">고화질</option><option value="basic">기본</option></select><p id="text-quality-note" class="muted" role="status">고화질이 기본입니다. 느린 기기는 기본을 선택하세요. 변경은 다음 실행부터 적용됩니다.</p><label for="text-shadow">글자 그림자</label><select id="text-shadow" aria-label="글자 그림자"><option value="off">끔</option><option value="on">켬</option></select><p id="text-shadow-note" class="muted" role="status">그림자는 기본으로 끕니다. 변경은 다음 실행부터 적용됩니다.</p><label for="restore">세이브 ZIP 가져오기</label><input id="restore" type="file" accept=".zip"><p class="muted">같은 슬롯은 백업 파일로 교체됩니다. 복원한 뒤 페이지를 다시 열어 주세요.</p><p id="save-status" role="status"></p><button id="reload" hidden>저장 완료 · 다시 열기</button><p class="muted">현재 버전 <span id="build-version-menu"></span></p><button id="check-update-menu" type="button">새 판 확인 (새로고침)</button><p class="update-message" role="status" aria-live="polite"></p></section></div>`;
function button(id:string){const c=controls[id as keyof typeof controls];const symbols:Record<string,string>={l:'L1',fast:'L2',z:'R2',r:'R1',menu:'X',y:'Y',confirm:'A',cancel:'B',select:'SELECT',start:'START'};const label=id==='menu'?'스카우터':id==='cancel'?'취소':c.label;return `<button type="button" data-control="${id}" aria-label="${symbols[id]?symbols[id]+' · ':''}${c.label}" aria-pressed="false"><span>${symbols[id]??c.label}</span>${symbols[id]?`<small>${label}</small>`:''}</button>`;}
onAudioRecovery(needed=>{$('audio-recovery').hidden=!needed;});
$('audio-retry').onclick=()=>{void wakeAudio();};
let diagnosticFrame=0;
diagnostics.subscribe(()=>{if(diagnosticFrame)return;diagnosticFrame=requestAnimationFrame(()=>{diagnosticFrame=0;
  const perf=diagnostics.performance, sample=perf.sample;
  if(sample)$('diagnostic-performance').textContent=`${sample.fps.toFixed(1)} FPS · 평균 ${sample.frameMs.toFixed(1)} ms/프레임 · ${sample.scene} (게임 업데이트 완료 간격 · 전환 연출 내부 프레임 제외 · 일시정지 중에는 마지막 값)`;
  if(perf.shouldSuggest&&running&&activeQuality==='high'&&textQuality==='high')$('performance-suggestion').hidden=false;
  const text=diagnostics.text(),area=$<HTMLTextAreaElement>('diagnostic-log');
  // 기록이 추가되어도 사용자가 복사하려고 선택한 범위를 유지한다.
  const selected=document.activeElement===area,start=area.selectionStart,end=area.selectionEnd,scroll=area.scrollTop;
  if(area.value!==text){area.value=text;if(selected){area.setSelectionRange(start,end);area.scrollTop=scroll;}else area.scrollTop=area.scrollHeight;}
  $('diagnostic-count').textContent=`(${text?text.split('\n').length:0}줄)`;
  $('runner-phase').textContent=diagnostics.phase;$('runner-notice').textContent=diagnostics.notice;$('runner-notice').hidden=!diagnostics.notice;
  $('diagnostic-phase').textContent=diagnostics.phase;$('diagnostic-notice').textContent=diagnostics.notice;$('diagnostic-notice').hidden=!diagnostics.notice;
  $('open-diagnostics').classList.toggle('attention',!!diagnostics.notice);
});});
function showDiagnostics(open:boolean){$<HTMLDetailsElement>('diagnostics').open=open;$('open-diagnostics').setAttribute('aria-expanded',String(open));if(open){mux.clear();$('close-diagnostics').focus();}else $('open-diagnostics').focus();}
$('open-diagnostics').onclick=()=>showDiagnostics(true);
$('close-diagnostics').onclick=()=>showDiagnostics(false);
$('diagnostics').addEventListener('toggle',()=>{$('open-diagnostics').setAttribute('aria-expanded',String($<HTMLDetailsElement>('diagnostics').open));});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$<HTMLDetailsElement>('diagnostics').open)showDiagnostics(false);});
$('copy-diagnostics').onclick=async()=>{const text=diagnostics.text();try{await navigator.clipboard.writeText(text);$('copy-status').textContent=' 복사했습니다.';}catch(e){diagnostics.log('복사 실패',e);const area=$<HTMLTextAreaElement>('diagnostic-log');area.focus();area.select();area.setSelectionRange(0,area.value.length);$('copy-status').textContent=' 자동 복사가 차단됐습니다. 아래 기록을 길게 눌러 복사해 주세요.';}};
void recordEnvironment().catch(e=>diagnostics.log('환경 검사 실패',e));
const runner=new GameRunner(), mux=new InputMux((b,d)=>runner.input(b,d));let busy=false,running=false,starting=false,displayReady=false,titleReturn=takeTitleReturn(sessionStorage);
const startRecovered=takeStartRecovered(sessionStorage),playReopened=takePlayReopen(sessionStorage);
// 시작하다 엔진이 출력 없이 멈추면 같은 문서에서 되살리지 않고 실행 환경을 새로 연다.
diagnostics.onReady=()=>{clearStartRetry(sessionStorage);hideLoading();};
// 멈춘 코어를 종료하려다 같이 묶일 수 있어 종료 호출 없이 바로 새로 연다. 두 번째부터는 두 배로 기다리고, 또 멈추면 다시 시작하지 않고 기록을 보여 준다.
// 첫 화면이 나올 때까지 검은 화면 대신 어디까지 왔는지 보여 준다. 사진만 봐도 멈춘 곳을 알 수 있게 마지막 기록도 적는다.
let loadingTimer:ReturnType<typeof setInterval>|undefined;
function showLoading(){
  const tick=()=>{
    const {seconds,last,phase}=diagnostics.loading();
    if(diagnostics.engineError){$('loading-text').textContent='엔진 오류로 멈췄습니다. 곧 다시 엽니다…';$('loading-detail').textContent=`v${displayVersion.replace(/^v/,'')} · ${diagnostics.engineError.slice(0,300)}`;return;}
    $('loading-text').textContent=`${loadingText(last)}… ${seconds}초`;
    $('loading-detail').textContent=`v${displayVersion.replace(/^v/,'')} · ${(last||phase).slice(0,200)}`;
    $('loading-log').hidden=seconds<40;
  };
  clearInterval(loadingTimer);loadingTimer=setInterval(tick,1000);tick();$('loading').hidden=false;
}
function hideLoading(){clearInterval(loadingTimer);$('loading').hidden=true;}
$('loading-log').onclick=()=>showDiagnostics(true);
diagnostics.onStall=()=>{if(running||starting)reopenEngine();};
function reopenEngine(){const count=noteStartStall(sessionStorage);if(diagnostics.engineError)sessionStorage.setItem(START_ERROR_KEY,diagnostics.engineError.slice(0,300));
  mux.clear();diagnostics.log('시작 멈춤',`${count}번째 · 실행 환경을 새로 엽니다.`);diagnostics.save();status('게임 엔진이 멈춰 다시 여는 중…');location.reload();}
// 플레이 중 멈춤: 먼저 소리 장치를 깨워 되살려 보고, 안 되면 다시 열지 묻는다. 갱신이 돌아오면 안내를 닫는다.
let freezeTimer:ReturnType<typeof setTimeout>|undefined,freezeLasting=false;
function showFreeze(stage:'try'|'reopen'|'input',lasting=false){
  clearTimeout(freezeTimer);freezeLasting=lasting;mux.clear();
  $('freeze-title').textContent=stage==='try'?'게임이 멈춘 것 같습니다':stage==='input'?'버튼이 게임에 닿지 않습니다':lasting?'게임 화면이 끊겼습니다':'되살아나지 않습니다';
  $('freeze-text').textContent=stage==='try'?'「이어서 하기」를 누르면 되살려 봅니다. 장면을 읽는 중이면 이 안내는 저절로 사라집니다.'
    :'다시 열면 타이틀로 갑니다. 저장하지 않은 진행은 사라집니다. 타이틀의 「자동 저장」을 고를 수 있으면 마지막으로 이긴 일반 전투 뒤부터 이어 할 수 있습니다.';
  $('freeze-continue').textContent=stage==='try'?'이어서 하기':'더 기다리기';$('freeze-continue').className=stage==='try'?'primary':'';
  $('freeze-reopen').hidden=stage==='try';$('freeze-reopen').className='primary';
  $('freeze-continue').onclick=()=>{
    if(stage!=='try'){hideFreeze();diagnostics.play.wait();return;}
    void runner.unlockAudio();$('freeze-text').textContent='되살리는 중…';freezeTimer=setTimeout(()=>showFreeze('reopen'),5000);
  };
  $('freeze-overlay').hidden=false;
}
function hideFreeze(){clearTimeout(freezeTimer);freezeLasting=false;$('freeze-overlay').hidden=true;}
diagnostics.onFreeze=()=>{if(running&&!freezeLasting)showFreeze('try');};
diagnostics.onThaw=()=>{if(!freezeLasting)hideFreeze();};
// 버튼이 닿지 않으면 먼저 눌린 상태를 모두 풀고, 그래도 안 되면 묻는다. 다시 닿으면 안내를 닫는다.
diagnostics.onInputLost=state=>{
  if(!running)return;
  if(state==='recover')mux.clear();
  else if(state==='dead'){if(!freezeLasting)showFreeze('input');}
  else if(!freezeLasting)hideFreeze();
};
// 그래픽을 잃으면 게임은 돌아도 화면이 돌아오지 않는다.
diagnostics.onGraphicsLost=()=>{if(running)showFreeze('reopen',true);};
$('freeze-reopen').onclick=()=>{notePlayReopen(sessionStorage);sessionStorage.setItem(TITLE_RETURN_KEY,'1');diagnostics.log('플레이 멈춤','사용자가 다시 열기를 골랐습니다.');diagnostics.save();location.reload();};
let activeQuality:TextQuality='high';let textQuality:TextQuality='high';let textShadow=false;
const status=(s:string)=>{$('status').textContent=s;};
const buildVersion=import.meta.env.VITE_APP_BUILD_VERSION??'dev';
const displayVersion=import.meta.env.VITE_APP_DISPLAY_VERSION??buildVersion;
$('build-version').textContent=displayVersion;$('build-version-menu').textContent=displayVersion;
const updateMessage=(text:string)=>document.querySelectorAll('.update-message').forEach(element=>{element.textContent=text;});
let updateHistory:Storage|undefined;try{updateHistory=window.sessionStorage;}catch{/* 저장소 차단 브라우저도 수동 갱신을 사용할 수 있다. */}
const updater='serviceWorker'in navigator?createAppUpdater({
  serviceWorker:navigator.serviceWorker,page:document,version:buildVersion,label:displayVersion,builtAt:Number(import.meta.env.VITE_APP_BUILD_TIME)||0,history:updateHistory,
  isPlaying:()=>starting||running,isIsolated:()=>crossOriginIsolated,
  reload:()=>location.reload(),notify:()=>{$('update-banner').hidden=false;},
  message:updateMessage,confirm:text=>window.confirm(text),log:error=>diagnostics.log('새 판 확인',error),
}):undefined;
const checkUpdate=async()=>{
  const buttons=[$<HTMLButtonElement>('check-update'),$<HTMLButtonElement>('check-update-menu')];
  buttons.forEach(button=>{button.disabled=true;});
  try{if(updater)await updater.check();else updateMessage('이 브라우저는 앱 갱신을 지원하지 않습니다.');}
  finally{buttons.forEach(button=>{button.disabled=false;});}
};
$('check-update').onclick=checkUpdate;$('check-update-menu').onclick=checkUpdate;
$('update-notice').onclick=()=>updater?.apply();
bindControls($('pad'),mux,(s,connected)=>{$('gamepad').textContent=s;document.body.classList.toggle('physical-pad',connected);});
async function refresh(){const game=await activeGame();$<HTMLButtonElement>('start').disabled=busy||!displayReady;$('ready').hidden=!game;$('setup').hidden=!!game;if(game)$('game-info').textContent=`${game.label} · ${(game.size/1048576).toFixed(1)} MiB · 이 기기에 보관 중`;}
async function runFileWorker(data:Record<string,unknown>){
  const worker=new Worker(new URL('./import.worker.ts',import.meta.url),{type:'module'});
  return new Promise<boolean>((resolve,reject)=>{worker.onmessage=({data})=>{
    if(data.progress)status(data.progress);
    try{const ready=finishGameFileWorker(data,()=>worker.terminate(),()=>{
      diagnostics.log('게임 파일 교체','새 번들 저장 완료 · 문서를 새로 연 뒤 시작합니다.');
      status('게임 파일 저장 완료 · 실행 환경을 새로 여는 중…');location.reload();
    });if(ready!==undefined)resolve(ready);}catch(e){reject(e);}
  };worker.onerror=e=>{worker.terminate();reject(Error(e.message));};worker.postMessage({...data,quality:textQuality,shadow:textShadow,base:new URL(import.meta.env.BASE_URL,location.href).href});});
}
async function prepareSavedGame(){
  if(!await activeGame()){displayReady=true;return;}
  busy=true;$<HTMLButtonElement>('start').disabled=true;
  $('setup').querySelectorAll('input,button').forEach(e=>(e as HTMLInputElement).disabled=true);
  try{try{const persistent=await navigator.storage.persist?.();diagnostics.log('storage.persist 자동 이전',persistent??'미지원');}catch(e){diagnostics.log('storage.persist 실패',e);}
    if(!await runFileWorker({migrate:true}))return;displayReady=true;status('글자 설정 준비 완료 · 세이브를 유지했습니다.');}
  catch(e){displayReady=true;status('글자 설정 적용 보류: '+(e as Error).message+' 기존 번들로 실행할 수 있습니다. 공간과 연결을 확인한 뒤 다시 열면 재시도합니다.');diagnostics.log('글자 설정 이전 보류',e);}
  finally{busy=false;$('setup').querySelectorAll('input,button').forEach(e=>(e as HTMLInputElement).disabled=false);await refresh();}
}
$('text-quality').addEventListener('change',async()=>{
  const select=$<HTMLSelectElement>('text-quality'),next=normalizeTextQuality(select.value);select.disabled=true;
  try{await put(TEXT_QUALITY_KEY,next);textQuality=next;if(next==='basic')$('performance-suggestion').hidden=true;$('text-quality-note').textContent='글자: '+(next==='high'?'고화질':'기본')+' · 다음 실행부터 적용됩니다. 게임 안에서 저장한 뒤 페이지를 다시 열어 주세요.';}
  catch(e){select.value=textQuality;$('text-quality-note').textContent='설정 저장 실패: '+(e as Error).message;}
  finally{select.disabled=false;}
});
$('performance-dismiss').onclick=()=>{diagnostics.performance.dismiss();$('performance-suggestion').hidden=true;};
$('performance-accept').onclick=async()=>{
  const button=$<HTMLButtonElement>('performance-accept');button.disabled=true;
  try{await put(TEXT_QUALITY_KEY,'basic');textQuality='basic';$<HTMLSelectElement>('text-quality').value='basic';$('text-quality-note').textContent='글자: 기본 · 다음 실행부터 적용됩니다. 게임 안에서 저장한 뒤 페이지를 다시 열어 주세요.';diagnostics.performance.dismiss();$('performance-suggestion').hidden=true;}
  catch(e){$('performance-result').textContent='설정 저장 실패: '+(e as Error).message;}
  finally{button.disabled=false;}
};
$('text-shadow').addEventListener('change',async()=>{
  const select=$<HTMLSelectElement>('text-shadow'),next=select.value==='on';select.disabled=true;
  try{await put(TEXT_SHADOW_KEY,next);textShadow=next;$('text-shadow-note').textContent='글자 그림자: '+(next?'켬':'끔')+' · 다음 실행부터 적용됩니다. 게임 안에서 저장한 뒤 페이지를 다시 열어 주세요.';}
  catch(e){select.value=textShadow?'on':'off';$('text-shadow-note').textContent='설정 저장 실패: '+(e as Error).message;}
  finally{select.disabled=false;}
});
async function importGame(data:Record<string,unknown>){if(busy)return;busy=true;displayReady=false;$<HTMLButtonElement>('start').disabled=true;$('setup').querySelectorAll('input,button').forEach(e=>(e as HTMLInputElement).disabled=true);try{await navigator.storage.persist?.();const estimate=await navigator.storage.estimate();const required=((data.bundle??data.original)as File).size*1.6;if(estimate.quota && estimate.quota-(estimate.usage??0)<required)throw Error('게임을 보관할 저장 공간이 부족합니다.');
  if(!await runFileWorker(data))return;displayReady=true;
  status('게임 파일을 이 기기에 저장했습니다.');await refresh();
}catch(e){displayReady=true;status('가져오기 실패: '+(e as Error).message);}finally{busy=false;$('setup').querySelectorAll('input,button').forEach(e=>(e as HTMLInputElement).disabled=false);await refresh();}}
$('zip-form').addEventListener('submit',e=>{e.preventDefault();const original=$<HTMLInputElement>('original').files?.[0],patch=$<HTMLInputElement>('patch').files?.[0],password=$<HTMLInputElement>('password').value;$<HTMLInputElement>('password').value='';if(original&&patch)void importGame({original,patch,password});});
$('bundle').addEventListener('change',()=>{const bundle=$<HTMLInputElement>('bundle').files?.[0];if(bundle)void importGame({bundle});});
// iOS에서만 있는 값이다. 브라우저와 홈 화면 앱은 저장 공간이 다르다.
$('other-browser').hidden=(navigator as Navigator&{standalone?:boolean}).standalone!==false;
$('replace').onclick=()=>{$('setup').hidden=false;$('ready').hidden=true;};
$('start').onclick=async()=>{if(running||starting||busy||!displayReady)return;starting=true;void runner.unlockAudio().catch(e=>diagnostics.log('오디오 활성화 실패',e));$<HTMLButtonElement>('start').disabled=true;status('게임 실행기를 여는 중…');try{const game=await activeGame();if(!game)throw Error('먼저 게임 파일을 넣어 주세요.');await navigator.storage.persist?.();$('screen').style.display='block';$('play').style.display='block';$('ready').hidden=true;$('help').hidden=true;$<HTMLDetailsElement>('diagnostics').open=false;document.body.classList.add('playing');activeQuality=await readBundleTextQuality(await gameBlob(game));const skipOpening=titleReturn;titleReturn=false;diagnostics.watch.patience=startStalls(sessionStorage)?2:1;showLoading();await runner.start(game,$<HTMLCanvasElement>('canvas'),activeQuality,skipOpening);running=true;status('');await runner.unlockAudio();}catch(e){hideLoading();running=false;document.body.classList.remove('playing');$('help').hidden=false;diagnostics.fail(e);if(runner.engineTouched){reopenEngine();return;}status('실행 실패: '+(e as Error).message);$('ready').hidden=false;$<HTMLButtonElement>('start').disabled=false;}finally{starting=false;}};
let muted=false;
$('sound').onclick=()=>{muted=!muted;$('sound').setAttribute('aria-pressed',String(muted));$('sound').setAttribute('aria-label',muted?'소리 켜기':'소리 끄기');$('sound').querySelector('small')!.textContent=muted?'소리 꺼짐':'소리 켜짐';void setAudioMuted(muted).catch(e=>status('소리 전환 실패: '+e.message));};
$('pause').onclick=()=>{mux.clear();runner.pause();$('overlay').hidden=false;};$('resume').onclick=()=>{$('overlay').hidden=true;runner.resume();};
$('return-title').onclick=()=>{confirmTitleReturn(text=>window.confirm(text),()=>{mux.clear();runner.pause();$<HTMLButtonElement>('return-title').disabled=true;$<HTMLButtonElement>('resume').disabled=true;$('save-status').textContent='타이틀로 돌아가는 중…';void requestTitleReturn(sessionStorage,()=>runner.flush(),()=>{runner.shutdown($<HTMLCanvasElement>('canvas'));setTimeout(()=>location.reload(),800);});});};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running){mux.clear();runner.pause();$('overlay').hidden=false;void runner.flush().catch(e=>status('저장 동기화 실패: '+e.message));}});
$('export').onclick=async()=>{try{await runner.flush();const files=await listSaves();if(!Object.keys(files).length)throw Error('게임 안에서 먼저 저장하세요.');const parts:Uint8Array<ArrayBuffer>[]=[];const w=new StoredZipWriter(async b=>{parts.push(b.slice() as Uint8Array<ArrayBuffer>);});for(const [p,b]of Object.entries(files))await w.add(p,b);await w.close();const url=URL.createObjectURL(new Blob(parts,{type:'application/zip'}));const a=document.createElement('a');a.href=url;a.download='dbzrpg-saves-'+new Date().toISOString().slice(0,10)+'.zip';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);$('save-status').textContent='세이브 백업을 내보냈습니다.';}catch(e){$('save-status').textContent=(e as Error).message;}};
$('restore').addEventListener('change',async()=>{try{const f=$<HTMLInputElement>('restore').files?.[0];if(!f)return;if(f.size>32*1048576)throw Error('백업 ZIP은 32MiB 이하여야 합니다.');const r=await ZipReader.open(f),files:Record<string,Blob>={};let size=0;for(const e of r.entries){if(!savePath(e.name))throw Error('허용하지 않는 백업 경로: '+e.name);size+=e.size;if(size>32*1048576)throw Error('백업 압축 해제 크기가 너무 큽니다.');files[e.name]=new Blob([await r.read(e) as Uint8Array<ArrayBuffer>]);}if(!Object.keys(files).length)throw Error('백업에 세이브가 없습니다.');await runner.prepareRestore();await restoreSaves(files);$('save-status').textContent='백업을 복원했습니다. 다시 열어 주세요.';$('reload').hidden=false;$<HTMLButtonElement>('resume').disabled=true;$<HTMLButtonElement>('return-title').disabled=true;}catch(e){runner.cancelRestore();$('save-status').textContent='복원 실패: '+(e as Error).message;}});
$('reload').onclick=()=>location.reload();
function checkOfflineReady(){
  const controller=navigator.serviceWorker.controller;if(!controller||!crossOriginIsolated)return;
  const channel=new MessageChannel();channel.port1.onmessage=e=>{
    // 새 제어권을 얻은 뒤 도착한 구 워커의 상태는 표시하지 않는다.
    if(controller===navigator.serviceWorker.controller){$('offline').textContent=e.data.ok?'오프라인 준비 완료':'오프라인 준비 실패';if(!e.data.ok)status(e.data.error);}
    channel.port1.close();
  };
  controller.postMessage({type:'CACHE_APP'},[channel.port2]);
}
if(updater)navigator.serviceWorker.addEventListener('controllerchange',checkOfflineReady);
// 첫 멈춤은 화면 어디든 한 번 눌러 다시 시작한다. 반복되면 시작을 권하지 않고 기록을 연다.
function showStartRecovered(count:number){
  const cause=takeStartError(sessionStorage),reason=cause?` 오류: ${cause}`:'';
  status(startRecoveredMessage(count)+reason);
  if(count>1){$<HTMLDetailsElement>('diagnostics').open=true;return;}
  showRestart(reason?'게임이 켜지다 오류가 나서 새로 열었습니다. 저장한 게임은 그대로 있습니다.'+reason:undefined);
}
function showRestart(text?:string){
  if(text)$('restart-text').textContent=text;
  const overlay=$('restart-overlay');overlay.hidden=false;overlay.onclick=()=>{overlay.hidden=true;$('start').click();};
}
async function boot(){try{textQuality=normalizeTextQuality(await kv(TEXT_QUALITY_KEY));$<HTMLSelectElement>('text-quality').value=textQuality;textShadow=normalizeTextShadow(await kv(TEXT_SHADOW_KEY));$<HTMLSelectElement>('text-shadow').value=textShadow?'on':'off';await refresh();await prepareSavedGame();const previousStall=diagnostics.previousStall();if(playReopened&&displayReady&&await activeGame())showRestart('게임을 새로 열었습니다. 오프닝 없이 바로 타이틀로 갑니다.');else if(startRecovered&&displayReady&&await activeGame())showStartRecovered(startRecovered);else if(previousStall&&displayReady&&await activeGame())status(previousStall+' · 「게임 시작」을 다시 눌러 보세요.');else if(titleReturn&&displayReady&&await activeGame())status('타이틀 복귀 준비 완료 · 「게임 시작」을 누르면 오프닝 없이 바로 타이틀로 갑니다.');if(!updater)throw Error('이 브라우저는 오프라인 설치를 지원하지 않습니다.');await updater.start(import.meta.env.BASE_URL);await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller){await new Promise<void>(resolve=>navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(),{once:true}));}if(!crossOriginIsolated){status('격리 환경을 적용하는 중입니다.');return;}checkOfflineReady();}catch(e){status((e as Error).message);}}
void boot();
