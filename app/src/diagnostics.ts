import {FramePerformance} from './performance';
import {StartWatchdog,engineErrorText} from './start-watchdog';
import {PlayWatchdog} from './play-watchdog';
import {InputWatchdog} from './input-watchdog';
// 진단은 이 기기 안(메모리·localStorage)에만 보관한다. 게임 파일·비밀번호를 기록하거나 전송하지 않는다.
function describe(value:unknown):string {
  if(value instanceof Error)return value.stack??`${value.name}: ${value.message}`;
  if(typeof value==='string')return value;
  try{const seen=new WeakSet<object>();return JSON.stringify(value,(_,v)=>{
    if(typeof v==='bigint')return String(v);
    if(v&&typeof v==='object'){if(seen.has(v))return '[순환 참조]';seen.add(v);}return v;
  })??String(value);}catch{return '[직렬화 불가]';}
}
// 게임 스크립트의 문법 경고는 수십 줄씩 나와 멈춘 지점 기록을 밀어낸다.
const RUBY_STYLE_WARNING=/warning: don't put space before argument parentheses$/;
// 이 오류가 나면 실행기는 되살아나지 않는다.
const FIRST_FRAME='게임 화면 시작';
const ENGINE_BROKEN=/memory access out of bounds|out of bounds memory|call stack size|엔진 스레드 오류|RuntimeError|Aborted|unreachable|실행기가 종료|WebGL 컨텍스트를 잃/;
export class Diagnostics {
  private lines:string[]=[];
  private listeners=new Set<()=>void>();
  private timer?:ReturnType<typeof setTimeout>;
  private outputs=0;
  private ready=false;
  private failed=false;
  performance=new FramePerformance();
  engineError='';
  notice='';phase='대기 중';
  memory?:()=>number;
  watch=new StartWatchdog();
  play=new PlayWatchdog();
  input=new InputWatchdog();
  onInputLost?:(state:'recover'|'dead'|'ok')=>void;
  onFreeze?:()=>void;onThaw?:()=>void;onGraphicsLost?:()=>void;
  onStall?:(last:string)=>void;onReady?:()=>void;
  private beat?:ReturnType<typeof setInterval>;
  private saveTimer?:ReturnType<typeof setTimeout>;
  private lastRunner='';private lastRunnerAt=0;private startedAt=0;private lastBeat=0;
  constructor(){
    // 앱이 강제 종료돼도 원인을 볼 수 있게 직전 실행 기록을 불러온다.
    try{const prev=globalThis.localStorage?.getItem('dbz-diag');if(prev)this.lines=prev.split('\n').map(l=>'[이전 실행] '+l).slice(-120);}catch{}
  }
  private persist(){clearTimeout(this.saveTimer);this.saveTimer=setTimeout(()=>this.save(),500);}
  save(){clearTimeout(this.saveTimer);try{globalThis.localStorage?.setItem('dbz-diag',this.lines.filter(l=>!l.startsWith('[이전 실행]')&&!RUBY_STYLE_WARNING.test(l)).slice(-200).join('\n'));}catch{}}
  private heartbeat(){
    const now=Date.now();if(now-this.lastBeat>15000){this.watch.touch();this.play.touch();}this.lastBeat=now;
    const mem=(()=>{try{return this.memory?Math.round(this.memory()/1048576)+'MB':'?';}catch{return '?';}})();
    const el=Math.round((Date.now()-this.startedAt)/1000),quiet=this.lastRunnerAt?Math.round((Date.now()-this.lastRunnerAt)/1000):-1;
    this.log('상태',`경과 ${el}초 · WASM 메모리 ${mem} · 마지막 실행기 출력 ${quiet}초 전`);
    this.phase=`${el}초 · ${mem} · ${this.lastRunner.slice(0,70)}`;this.update();
    if(this.watch.stalled()){this.watch.stop();const last=this.watch.lastOutput;this.log('시작 멈춤',`실행기 출력이 끊겼습니다 · 마지막 출력: ${last||'없음'}`);this.save();this.onStall?.(last);}
    if(this.play.check()){this.log('플레이 멈춤',`게임 화면 갱신이 끊겼습니다 · 장면: ${this.performance.sample?.scene??'모름'} · 마지막 출력: ${this.lastRunner||'없음'}`);this.save();this.onFreeze?.();}
  }
  // 켜지는 동안 화면에 보여 줄 값.
  loading(){return {seconds:this.startedAt?Math.round((Date.now()-this.startedAt)/1000):0,last:this.lastRunner,phase:this.phase};}
  text(){return this.lines.join('\n');}
  // 앱을 강제로 닫았어도 직전 실행이 타이틀 전에 어디서 멈췄는지 시작 화면에 보여 준다.
  previousStall():string|undefined{
    const prev=this.lines.filter(l=>l.startsWith('[이전 실행] ')).map(l=>l.replace(/^\[이전 실행\] /,''));
    let begin=-1;for(let i=prev.length-1;i>=0;i--)if(prev[i].includes('[단계] 실행 환경 확인 중')){begin=i;break;}
    if(begin<0)return;
    const run=prev.slice(begin);if(run.some(l=>l.includes(FIRST_FRAME)))return;
    let beat:string|undefined,last:string|undefined;
    for(let i=run.length-1;i>=0&&(!beat||!last);i--){
      if(!beat)beat=run[i].match(/\[상태\] 경과 (\d+)초/)?.[1];
      if(!last&&/\[(실행기 print(Err)?|오류|시작 멈춤)\]/.test(run[i])&&!RUBY_STYLE_WARNING.test(run[i]))last=run[i].replace(/^\[[^\]]*\] /,'').replace(/\[(libretro|mkxp-z)[^\]]*\]\s*/g,'');
    }
    return `직전 실행이 타이틀 전에 멈췄습니다${beat?` (경과 ${beat}초)`:''} · 마지막 기록: ${last?last.slice(0,160):'없음'}`;
  }
  subscribe(fn:()=>void){this.listeners.add(fn);fn();return ()=>{this.listeners.delete(fn);};}
  private update(){for(const fn of this.listeners)fn();}
  log(source:string,...values:unknown[]){
    const stamp=new Date().toISOString();
    for(const line of values.map(describe).join(' ').split(/\r?\n/))this.lines.push(`[${stamp}] [${source}] ${line.slice(0,4000)}`);
    this.lines=this.lines.slice(-400);this.persist();this.update();
  }
  stage(message:string){this.phase=message;this.log('단계',message);}
  begin(){this.performance=new FramePerformance();clearTimeout(this.timer);clearInterval(this.beat);this.startedAt=this.lastBeat=Date.now();this.beat=setInterval(()=>this.heartbeat(),5000);this.outputs=0;this.engineError='';this.ready=false;this.failed=false;this.notice='';this.watch.stop();this.play.reset();this.input.reset();
    this.stage('실행 환경 확인 중…');this.timer=setTimeout(()=>{
      if(this.failed)return;
      if(!this.outputs||!this.ready){this.notice=!this.outputs?'20초 동안 실행기 출력이 없습니다. 로딩 또는 워커 초기화가 멈췄을 수 있습니다.':'20초가 지났지만 실행기 준비가 끝나지 않았습니다.';this.log('주의',this.notice);}
    },20000);
  }
  // 코어를 띄운 뒤부터만 감시한다. 실행기 파일 받기·컴파일은 네트워크에 따라 오래 걸릴 수 있다.
  started(){this.ready=true;this.watch.begin();this.stage('실행기 시작 호출 완료 · 게임 화면을 확인해 주세요.');if(!this.failed&&this.outputs)this.notice='';this.update();}
  runner(kind:'print'|'printErr',...values:unknown[]){
    const text=values.map(describe).join(' ');
    this.performance.accept(text);this.outputs++;this.lastRunnerAt=Date.now();
    if(this.watch.output(text)==='ready'){this.stage(FIRST_FRAME);this.onReady?.();}
    if(this.play.output(text)==='thawed'){this.log('플레이 멈춤','게임 화면 갱신이 돌아왔습니다.');this.onThaw?.();}
    const input=this.input.output(text);
    if(input){this.log('입력 끊김',{recover:'누른 버튼이 게임에 닿지 않아 눌린 상태를 모두 풉니다.',dead:'풀어 준 뒤에도 버튼이 닿지 않습니다.',ok:'버튼이 다시 닿습니다.'}[input]);this.save();this.onInputLost?.(input);}
    const broken=engineErrorText(text);
    if(broken!==undefined){this.engineError||=broken;this.log('실행기 '+kind,...values);this.fail('엔진 스레드 오류: '+broken);this.save();return;}
    if(text.includes('[web-engine] WebGL context lost')){this.fail('WebGL 컨텍스트를 잃었습니다. 페이지를 다시 열어 주세요.');this.save();this.onGraphicsLost?.();return;}
    if(this.ready&&!this.failed)this.notice='';
    // 정상 성능 패킷은 내부 표시에만 사용한다. 잘못된 패킷·오류는 보존한다.
    const plain=text.replace(/^(?:\[(?:libretro INFO|mkxp-z stdout)\]\s*)+/,'');
    if(/^\[WP_FRAME\]\t\d+\t[\d.]+\t\w+$/.test(plain)||plain==='[WP_RESET]'||plain==='[WP_KEY]'||/^\[WP_POLL\]\t\d+\t\d+$/.test(plain)){this.update();return;}
    this.lastRunner=text.replace(/\[(libretro|mkxp-z)[^\]]*\]\s*/g,'');this.log('실행기 '+kind,...values);
  }
  fail(error:unknown){this.failed=true;if(ENGINE_BROKEN.test(describe(error))){this.watch.broken();this.play.broken();}clearTimeout(this.timer);this.notice='실행 오류: '+describe(error);this.log('오류',error);}
  install(target:EventTarget,host:Pick<Console,'log'|'warn'|'error'>=console){
    const originals={log:host.log,warn:host.warn,error:host.error};
    for(const level of ['log','warn','error'] as const){const original=host[level];host[level]=(...args:unknown[])=>{this.log('console.'+level,...args);original.apply(host,args);};}
    const error=(e:Event)=>{const v=e as ErrorEvent;this.fail(v.error??`${v.message??'리소스 로딩 실패'} ${v.filename??''}:${v.lineno??''}`);};
    const rejection=(e:Event)=>this.fail((e as PromiseRejectionEvent).reason);
    target.addEventListener('error',error);target.addEventListener('unhandledrejection',rejection);
    return ()=>{Object.assign(host,originals);target.removeEventListener('error',error);target.removeEventListener('unhandledrejection',rejection);};
  }
}
export const diagnostics=new Diagnostics();
