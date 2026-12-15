import {beforeEach,afterEach,it,expect,vi} from 'vitest';

// Web Audio와 iOS interrupted 상태만 대체하고 이벤트 전달은 실제 EventTarget을 쓴다.
class Context extends EventTarget {
  state='suspended';
  attempts=0;
  blocked=false;
  pending=false;
  async resume(){this.attempts++;if(this.blocked)throw Error('gesture required');if(this.pending)return new Promise<void>(()=>{});this.state='running';}
  async suspend(){this.state='suspended';}
  close(){this.state='closed';this.dispatchEvent(new Event('statechange'));}
}
let host:EventTarget&{AudioContext:typeof Context;webkitAudioContext?:typeof Context};
let doc:EventTarget&{hidden:boolean};
beforeEach(()=>{
  vi.resetModules();host=Object.assign(new EventTarget(),{AudioContext:Context,webkitAudioContext:Context});
  doc=Object.assign(new EventTarget(),{hidden:false});vi.stubGlobal('window',host);vi.stubGlobal('document',doc);
});
afterEach(()=>vi.unstubAllGlobals());
const settle=()=>new Promise(resolve=>setTimeout(resolve,0));

it('음소거를 복귀와 패드 터치가 해제하지 않고 다시 켜면 실제 컨텍스트를 재개한다',async()=>{
  const {trackAudio,wakeAudio,setAudioMuted}=await import('./audio');trackAudio();const a=new host.AudioContext();await wakeAudio();
  await setAudioMuted(true);expect(a.state).toBe('suspended');
  host.dispatchEvent(new Event('focus'));doc.dispatchEvent(new Event('pointerdown'));await settle();expect(a.state).toBe('suspended');
  const late=new host.AudioContext();await settle();expect(late.state).toBe('suspended');
  await setAudioMuted(false);expect([a.state,late.state]).toEqual(['running','running']);
});
it('음소거 중 running으로 새로 생성된 컨텍스트도 즉시 중단한다',async()=>{
  host.AudioContext=class extends Context{state='running';};
  const {trackAudio,setAudioMuted}=await import('./audio');trackAudio();await setAudioMuted(true);
  const a=new host.AudioContext();await settle();expect(a.state).toBe('suspended');
});
it('진행 중인 자동 복구가 음소거 뒤 완료되어도 다시 중단한다',async()=>{
  const {trackAudio,wakeAudio,setAudioMuted}=await import('./audio');trackAudio();const a=new host.AudioContext();
  let finish!:()=>void;a.resume=()=>new Promise<void>(resolve=>{finish=()=>{a.state='running';resolve();};});
  const pending=wakeAudio();await setAudioMuted(true);finish();await pending;expect(a.state).toBe('suspended');
});
it('실행기가 컨텍스트 resume을 직접 반복 호출해도 사용자 음소거를 유지한다',async()=>{
  const {trackAudio,wakeAudio,setAudioMuted}=await import('./audio');trackAudio();const a=new host.AudioContext();await wakeAudio();await setAudioMuted(true);
  await a.resume();await a.resume();expect(a.state).toBe('suspended');
  await setAudioMuted(false);expect(a.state).toBe('running');
});

it('실행기 생성자·별칭을 한 번 감싸고 활성화 뒤 생성된 컨텍스트도 재개한다',async()=>{
  const {trackAudio,wakeAudio}=await import('./audio');trackAudio();const tracked=host.AudioContext;trackAudio();expect(host.AudioContext).toBe(tracked);
  const a=new host.AudioContext(),b=new host.webkitAudioContext!();expect(a).toBeInstanceOf(Context);await wakeAudio();expect([a.state,b.state]).toEqual(['running','running']);
  const late=new host.AudioContext();await settle();expect(late.state).toBe('running');
});
it.each(['visibilitychange','pageshow','focus'])('앱 복귀 %s에서 interrupted와 suspended를 재개한다',async event=>{
  const {trackAudio,wakeAudio}=await import('./audio');trackAudio();const a=new host.AudioContext(),b=new host.AudioContext();await wakeAudio();a.state='interrupted';b.state='suspended';
  (event==='visibilitychange'?doc:host).dispatchEvent(new Event(event));await settle();expect([a.state,b.state]).toEqual(['running','running']);
});
it('자동 복구가 거절되거나 중단 상태로 남으면 다음 패드 터치에서 다시 시도한다',async()=>{
  const {trackAudio,wakeAudio}=await import('./audio');trackAudio();const a=new host.AudioContext();await wakeAudio();a.state='interrupted';a.blocked=true;
  host.dispatchEvent(new Event('pageshow'));await settle();expect(a.state).toBe('interrupted');
  a.blocked=false;a.pending=true;doc.dispatchEvent(new Event('pointerdown'));await settle();expect(a.state).toBe('interrupted');
  a.pending=false;doc.dispatchEvent(new Event('touchstart'));await settle();expect(a.state).toBe('running');expect(a.attempts).toBe(4);
});
it('한 컨텍스트의 재개 거절이 다른 컨텍스트를 막지 않고 닫힌 컨텍스트는 제외한다',async()=>{
  const {trackAudio,wakeAudio}=await import('./audio');trackAudio();const a=new host.AudioContext(),b=new host.AudioContext(),closed=new host.AudioContext();a.blocked=true;closed.close();
  await expect(wakeAudio()).resolves.toBeUndefined();expect(b.state).toBe('running');expect(closed.attempts).toBe(0);
});
it('숨겨진 동안과 첫 사용자 활성화 전에는 자동 재개하지 않는다',async()=>{
  const {trackAudio,wakeAudio}=await import('./audio');trackAudio();const a=new host.AudioContext();host.dispatchEvent(new Event('focus'));await settle();expect(a.attempts).toBe(0);
  await wakeAudio();a.state='suspended';doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));host.dispatchEvent(new Event('focus'));await settle();expect(a.attempts).toBe(1);
});

it('키 입력 capture에서 복귀 뒤 모든 컨텍스트를 다시 재개한다',async()=>{
  const {trackAudio,wakeAudio}=await import('./audio');trackAudio();const a=new host.AudioContext(),b=new host.webkitAudioContext!();await wakeAudio();
  a.state='interrupted';b.state='suspended';doc.dispatchEvent(new Event('keydown'));await settle();expect([a.state,b.state]).toEqual(['running','running']);
});
it('페이지가 보이는 중 interrupted 상태 변경도 복구하고 pagehide 동안은 기다린다',async()=>{
  const {trackAudio,wakeAudio}=await import('./audio');trackAudio();const a=new host.AudioContext();await wakeAudio();
  a.state='interrupted';a.dispatchEvent(new Event('statechange'));await settle();expect(a.state).toBe('running');
  host.dispatchEvent(new Event('pagehide'));a.state='interrupted';a.dispatchEvent(new Event('statechange'));await settle();expect(a.state).toBe('interrupted');
  host.dispatchEvent(new Event('pageshow'));await settle();expect(a.state).toBe('running');
});
it('재개 거절과 미완료에도 안내를 표시하고 실제 running 또는 음소거면 숨긴다',async()=>{
  vi.useFakeTimers();
  try{
    const audio=await import('./audio');audio.trackAudio();const a=new host.AudioContext();await audio.wakeAudio();
    const hints:boolean[]=[];audio.onAudioRecovery(needed=>hints.push(needed));
    a.state='interrupted';a.pending=true;host.dispatchEvent(new Event('focus'));
    await vi.advanceTimersByTimeAsync(1000);expect(hints.at(-1)).toBe(true);
    a.pending=false;a.blocked=true;doc.dispatchEvent(new Event('keydown'));await vi.advanceTimersByTimeAsync(1000);expect(hints.at(-1)).toBe(true);
    a.blocked=false;doc.dispatchEvent(new Event('pointerdown'));await vi.advanceTimersByTimeAsync(1000);expect(a.state).toBe('running');expect(hints.at(-1)).toBe(false);
    a.state='interrupted';a.blocked=true;host.dispatchEvent(new Event('focus'));await vi.advanceTimersByTimeAsync(1000);expect(hints.at(-1)).toBe(true);
    await audio.setAudioMuted(true);expect(hints.at(-1)).toBe(false);
  }finally{vi.useRealTimers();}
});
it('실행기가 반환값을 버려도 재개 거절은 처리하고 다음 입력에서 복구한다',async()=>{
  const audio=await import('./audio');audio.trackAudio();const a=new host.AudioContext();await audio.wakeAudio();
  a.state='interrupted';a.blocked=true;void a.resume();await settle();
  a.blocked=false;doc.dispatchEvent(new Event('keydown'));await settle();expect(a.state).toBe('running');
});
