import { afterEach, expect, it, vi } from 'vitest';
import { Diagnostics } from './diagnostics';
it('실행기 성능 로그를 받아 진단에 노출하고 새 실행에서 초기화한다',()=>{
 vi.useFakeTimers();const d=new Diagnostics();d.runner('printErr','[mkxp-z stdout] [WP_FRAME]\t60\t2000\tScene_Map');
 expect(d.performance.sample?.fps).toBe(30);d.begin();expect(d.performance.sample).toBeUndefined();
});
afterEach(()=>vi.useRealTimers());
it('성능 샘플은 내부 값만 갱신하며 진단의 오류를 밀어내지 않는다',()=>{
 const d=new Diagnostics();d.runner('printErr','중요 오류');
 for(let i=0;i<450;i++)d.runner('printErr','[mkxp-z stdout] [WP_FRAME]\t60\t2000\tScene_Map');
 expect(d.performance.sample?.fps).toBe(30);expect(d.text()).toContain('중요 오류');expect(d.text()).not.toContain('[WP_FRAME]');
 d.runner('print','[WP_RESET]');expect(d.text()).not.toContain('[WP_RESET]');
 d.runner('printErr','[WP_FRAME] malformed 실제 오류');expect(d.text()).toContain('실제 오류');
});
it('여러 줄과 순환 객체도 기록하고 최근 400줄만 보존한다',()=>{
  const d=new Diagnostics(); const circular:any={};circular.self=circular;
  d.log('test',circular,Error('원인'));expect(d.text()).toContain('원인');
  d.log('test',Array.from({length:405},(_,i)=>`행-${i}`).join('\n'));
  expect(d.text().split('\n')).toHaveLength(400);expect(d.text()).not.toContain('행-4\n');expect(d.text()).toContain('행-404');
});
it('20초 동안 출력이 없거나 초기 출력 뒤 준비가 멈추면 경고한다',()=>{
  vi.useFakeTimers();const d=new Diagnostics();d.begin();vi.advanceTimersByTime(20000);
  expect(d.notice).toContain('20초');expect(d.notice).toContain('출력');
  d.begin();d.runner('print','첫 로그');vi.advanceTimersByTime(20000);expect(d.notice).toContain('준비');
});
it('시작 완료와 출력이 있으면 경고하지 않고 예외는 이후 단계로 지우지 않는다',()=>{
  vi.useFakeTimers();const d=new Diagnostics();d.begin();d.runner('print','정상');d.started();vi.advanceTimersByTime(20000);expect(d.notice).toBe('');
  d.fail(Error('실패'));d.stage('다음 단계');d.started();expect(d.notice).toContain('실패');
});
it('전역 콘솔과 예외를 수집하며 원래 콘솔도 호출한다',()=>{
  const target=new EventTarget() as any;const original=vi.fn();const host={log:original,warn:original,error:original};
  const d=new Diagnostics();const restore=d.install(target,host);host.log('출력',42);
  const event=new Event('error');Object.assign(event,{error:Error('전역 예외')});target.dispatchEvent(event);
  const rejection=new Event('unhandledrejection');Object.assign(rejection,{reason:Error('거절')});target.dispatchEvent(rejection);
  expect(original).toHaveBeenCalledWith('출력',42);expect(d.text()).toContain('전역 예외');expect(d.text()).toContain('거절');expect(d.notice).toContain('거절');restore();expect(host.log).toBe(original);
});
it('늦게 실행기 출력이 재개되면 무출력 경고를 해제하되 예외는 유지한다',()=>{
  vi.useFakeTimers();const d=new Diagnostics();d.begin();d.started();vi.advanceTimersByTime(20000);expect(d.notice).toContain('20초');
  d.runner('print','늦은 출력');expect(d.notice).toBe('');d.fail('실제 예외');d.runner('print','후속 출력');expect(d.notice).toContain('실제 예외');
});
it('시작 중 저장소를 연 뒤 출력이 끊기면 멈춤을 한 번만 알리고 기록한다',()=>{
  vi.useFakeTimers();const d=new Diagnostics(),stalls:string[]=[];d.onStall=last=>stalls.push(last);d.begin();d.started();
  d.runner('print','[OPFS] Mount OPFS at /nostalgist/persistent');vi.advanceTimersByTime(25000);
  expect(stalls).toHaveLength(1);expect(stalls[0]).toContain('Mount OPFS');expect(d.text()).toContain('시작 멈춤');
  vi.advanceTimersByTime(60000);expect(stalls).toHaveLength(1);
});
it('타이틀 준비를 알리고 그 뒤에는 멈춤으로 보지 않는다',()=>{
  vi.useFakeTimers();const d=new Diagnostics(),events:string[]=[];d.onStall=()=>events.push('stall');d.onReady=()=>events.push('ready');d.begin();d.started();
  d.runner('print','[OPFS] Mount OPFS at /nostalgist/persistent');d.runner('printErr','[libretro INFO] [mkxp-z stdout] [WP_RESET]');
  vi.advanceTimersByTime(300000);expect(events).toEqual(['ready']);
});
it('일시정지 중에는 멈춤으로 보지 않고 일반 오류가 나도 감시를 이어 간다',()=>{
  vi.useFakeTimers();const d=new Diagnostics(),stalls:string[]=[];d.onStall=last=>stalls.push(last);d.begin();d.started();
  d.runner('print','[OPFS] Mount OPFS at /nostalgist/persistent');d.watch.pause();vi.advanceTimersByTime(60000);expect(stalls).toHaveLength(0);
  d.watch.resume();d.fail(Error('실제 오류'));vi.advanceTimersByTime(15000);expect(stalls).toHaveLength(0);vi.advanceTimersByTime(15000);expect(stalls).toHaveLength(1);
});
it('시작 중 엔진이 깨지는 오류가 나면 10초 안에 알린다',()=>{
  vi.useFakeTimers();const d=new Diagnostics(),stalls:string[]=[];d.onStall=last=>stalls.push(last);d.begin();d.started();d.runner('print','Loading path cache...');
  d.fail(new Error('RuntimeError: memory access out of bounds'));vi.advanceTimersByTime(10000);expect(stalls).toHaveLength(1);
});
it('앱이 잠들었다 깨어난 시간은 멈춤으로 세지 않는다',()=>{
  vi.useFakeTimers();const d=new Diagnostics(),stalls:string[]=[];d.onStall=last=>stalls.push(last);d.begin();d.started();d.runner('print','[OPFS] Mount OPFS at /x');
  vi.setSystemTime(Date.now()+300000);vi.advanceTimersByTime(5000);expect(stalls).toHaveLength(0);vi.advanceTimersByTime(25000);expect(stalls).toHaveLength(1);
});
it('루비 문법 경고 줄은 다음 실행용 기록에 남기지 않는다',()=>{
  vi.useFakeTimers();const store=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>{store.set(k,v);}});
  try{const d=new Diagnostics();d.runner('printErr',"[libretro WARN] [mkxp-z stderr] 009:Share:532: warning: don't put space before argument parentheses");d.runner('print','중요한 줄');
  vi.advanceTimersByTime(600);expect(store.get('dbz-diag')).toContain('중요한 줄');expect(store.get('dbz-diag')).not.toContain("don't put space");expect(d.text()).toContain("don't put space");}
  finally{vi.unstubAllGlobals();}
});
it('직전 실행이 타이틀 전에 멈췄으면 마지막 실행기 출력과 경과 시간을 요약한다',()=>{
  const prev=['[t] [환경] {}','[t] [단계] 실행 환경 확인 중…','[t] [실행기 print] [OPFS] Mount OPFS at /nostalgist/persistent',
    "[t] [실행기 printErr] [libretro WARN] [mkxp-z stderr] 009:Share:532: warning: don't put space before argument parentheses",'[t] [상태] 경과 35초 · WASM 메모리 128MB · 마지막 실행기 출력 34초 전'].join('\n');
  vi.stubGlobal('localStorage',{getItem:()=>prev,setItem(){}});
  try{const s=new Diagnostics().previousStall();expect(s).toContain('타이틀 전에 멈췄');expect(s).toContain('35초');expect(s).toContain('Mount OPFS');expect(s).not.toContain('warning');}
  finally{vi.unstubAllGlobals();}
});
it('직전 실행이 타이틀까지 갔거나 시작하지 않았으면 요약하지 않는다',()=>{
  for(const prev of [['[t] [단계] 실행 환경 확인 중…','[t] [단계] 게임 화면 시작','[t] [상태] 경과 900초'].join('\n'),'[t] [환경] {}','']){
    vi.stubGlobal('localStorage',{getItem:()=>prev,setItem(){}});
    try{expect(new Diagnostics().previousStall()).toBeUndefined();}finally{vi.unstubAllGlobals();}
  }
});
it('실행기 파일을 받고 준비하는 동안은 멈춤으로 보지 않는다',()=>{
  vi.useFakeTimers();const d=new Diagnostics(),stalls:string[]=[];d.onStall=last=>stalls.push(last);d.begin();
  vi.advanceTimersByTime(300000);expect(stalls).toHaveLength(0);d.started();vi.advanceTimersByTime(95000);expect(stalls).toHaveLength(1);
});
it('멈춤 기록은 기다리지 않고 바로 다음 실행용으로 저장한다',()=>{
  vi.useFakeTimers();const store=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>{store.set(k,v);}});
  try{const d=new Diagnostics();let saved='';d.onStall=()=>{saved=store.get('dbz-diag')??'';};d.begin();d.started();
  d.runner('print','[OPFS] Mount OPFS at /nostalgist/persistent');vi.advanceTimersByTime(25000);expect(saved).toContain('시작 멈춤');
  d.log('추가','다시 열기 직전');d.save();expect(store.get('dbz-diag')).toContain('다시 열기 직전');}
  finally{vi.unstubAllGlobals();}
});
it('시작 전에는 켜지는 시간을 0초로 보여 준다',()=>{expect(new Diagnostics().loading().seconds).toBe(0);});
it('엔진 스레드가 죽었다는 출력을 깨진 오류로 보고 10초 안에 다시 열게 한다',()=>{
  vi.useFakeTimers();const d=new Diagnostics();let stalls=0;d.onStall=()=>{stalls++;};d.begin();d.started();d.runner('print','Loading path cache...');
  d.runner('printErr','worker sent an error! blob:https://a.b/1:9: RangeError: Maximum call stack size exceeded.');
  expect(d.engineError).toContain('Maximum call stack');expect(d.notice).toContain('엔진 스레드 오류');vi.advanceTimersByTime(10000);expect(stalls).toBe(1);
});
