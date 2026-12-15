import {FramePerformance} from './performance';
// 진단은 이 기기 안(메모리·localStorage)에만 보관한다. 게임 파일·비밀번호를 기록하거나 전송하지 않는다.
function describe(value:unknown):string {
  if(value instanceof Error)return value.stack??`${value.name}: ${value.message}`;
  if(typeof value==='string')return value;
  try{const seen=new WeakSet<object>();return JSON.stringify(value,(_,v)=>{
    if(typeof v==='bigint')return String(v);
    if(v&&typeof v==='object'){if(seen.has(v))return '[순환 참조]';seen.add(v);}return v;
  })??String(value);}catch{return '[직렬화 불가]';}
}
export class Diagnostics {
  private lines:string[]=[];
  private listeners=new Set<()=>void>();
  private timer?:ReturnType<typeof setTimeout>;
  private outputs=0;
  private ready=false;
  private failed=false;
  performance=new FramePerformance();
  notice='';phase='대기 중';
  memory?:()=>number;
  private beat?:ReturnType<typeof setInterval>;
  private saveTimer?:ReturnType<typeof setTimeout>;
  private lastRunner='';private lastRunnerAt=0;private startedAt=0;
  constructor(){
    // 앱이 강제 종료돼도 원인을 볼 수 있게 직전 실행 기록을 불러온다.
    try{const prev=globalThis.localStorage?.getItem('dbz-diag');if(prev)this.lines=prev.split('\n').map(l=>'[이전 실행] '+l).slice(-120);}catch{}
  }
  private persist(){clearTimeout(this.saveTimer);this.saveTimer=setTimeout(()=>{try{globalThis.localStorage?.setItem('dbz-diag',this.lines.filter(l=>!l.startsWith('[이전 실행]')).slice(-200).join('\n'));}catch{}},500);}
  private heartbeat(){
    const mem=(()=>{try{return this.memory?Math.round(this.memory()/1048576)+'MB':'?';}catch{return '?';}})();
    const el=Math.round((Date.now()-this.startedAt)/1000),quiet=this.lastRunnerAt?Math.round((Date.now()-this.lastRunnerAt)/1000):-1;
    this.log('상태',`경과 ${el}초 · WASM 메모리 ${mem} · 마지막 실행기 출력 ${quiet}초 전`);
    this.phase=`${el}초 · ${mem} · ${this.lastRunner.slice(0,70)}`;this.update();
  }
  text(){return this.lines.join('\n');}
  subscribe(fn:()=>void){this.listeners.add(fn);fn();return ()=>{this.listeners.delete(fn);};}
  private update(){for(const fn of this.listeners)fn();}
  log(source:string,...values:unknown[]){
    const stamp=new Date().toISOString();
    for(const line of values.map(describe).join(' ').split(/\r?\n/))this.lines.push(`[${stamp}] [${source}] ${line.slice(0,4000)}`);
    this.lines=this.lines.slice(-400);this.persist();this.update();
  }
  stage(message:string){this.phase=message;this.log('단계',message);}
  begin(){this.performance=new FramePerformance();clearTimeout(this.timer);clearInterval(this.beat);this.startedAt=Date.now();this.beat=setInterval(()=>this.heartbeat(),5000);this.outputs=0;this.ready=false;this.failed=false;this.notice='';
    this.stage('실행 환경 확인 중…');this.timer=setTimeout(()=>{
      if(this.failed)return;
      if(!this.outputs||!this.ready){this.notice=!this.outputs?'20초 동안 실행기 출력이 없습니다. 로딩 또는 워커 초기화가 멈췄을 수 있습니다.':'20초가 지났지만 실행기 준비가 끝나지 않았습니다.';this.log('주의',this.notice);}
    },20000);
  }
  started(){this.ready=true;this.stage('실행기 시작 호출 완료 · 게임 화면을 확인해 주세요.');if(!this.failed&&this.outputs)this.notice='';this.update();}
  runner(kind:'print'|'printErr',...values:unknown[]){
    const text=values.map(describe).join(' ');
    this.performance.accept(text);this.outputs++;this.lastRunnerAt=Date.now();
    if(this.ready&&!this.failed)this.notice='';
    // 정상 성능 패킷은 내부 표시에만 사용한다. 잘못된 패킷·오류는 보존한다.
    const plain=text.replace(/^(?:\[(?:libretro INFO|mkxp-z stdout)\]\s*)+/,'');
    if(/^\[WP_FRAME\]\t\d+\t[\d.]+\t\w+$/.test(plain)||plain==='[WP_RESET]'){this.update();return;}
    this.lastRunner=text.replace(/\[(libretro|mkxp-z)[^\]]*\]\s*/g,'');this.log('실행기 '+kind,...values);
  }
  fail(error:unknown){this.failed=true;clearTimeout(this.timer);this.notice='실행 오류: '+describe(error);this.log('오류',error);}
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
