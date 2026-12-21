import {expect,it,vi} from 'vitest';
import {PlayWatchdog,notePlayReopen,takePlayReopen} from './play-watchdog';
import {Diagnostics} from './diagnostics';
const FRAME='[libretro INFO] [mkxp-z stdout] [WP_FRAME]\t120\t2000\tScene_Map';
const clock=()=>{let t=0;return {now:()=>t,add:(ms:number)=>{t+=ms;}};};
it('갱신 보고가 온 뒤 15초 넘게 끊기면 한 번만 알린다',()=>{
  const c=clock(),w=new PlayWatchdog(c.now);w.output(FRAME);c.add(15000);expect(w.check()).toBe(false);c.add(1);expect(w.check()).toBe(true);expect(w.check()).toBe(false);
});
it('갱신 보고가 한 번도 없으면 감시하지 않는다',()=>{const c=clock(),w=new PlayWatchdog(c.now);w.output('다른 출력');c.add(600000);expect(w.check()).toBe(false);});
it('장면이 바뀌거나 다른 출력이 있으면 살아 있는 것으로 본다',()=>{
  const c=clock(),w=new PlayWatchdog(c.now);w.output(FRAME);for(const text of ['[WP_RESET]','그림 읽는 중','[WP_RESET]']){c.add(14000);w.output(text);expect(w.check()).toBe(false);}
});
it('멈췄다가 갱신이 돌아오면 풀림을 알리고 다시 감시한다',()=>{
  const c=clock(),w=new PlayWatchdog(c.now);w.output(FRAME);c.add(20000);expect(w.check()).toBe(true);expect(w.output('오류 줄')).toBeUndefined();expect(w.output('[WP_RESET]')).toBe('thawed');
  c.add(20000);expect(w.check()).toBe(true);
});
it('일시정지와 앱이 잠든 시간은 세지 않고 더 기다리기는 다시 센다',()=>{
  const c=clock(),w=new PlayWatchdog(c.now);w.output(FRAME);w.pause();c.add(600000);expect(w.check()).toBe(false);w.resume();expect(w.check()).toBe(false);
  c.add(600000);w.touch();expect(w.check()).toBe(false);c.add(15001);expect(w.check()).toBe(true);w.wait();expect(w.check()).toBe(false);c.add(15001);expect(w.check()).toBe(true);
});
it('엔진이 깨진 오류 뒤에는 5초만 기다리고 갱신이 이어지면 무시한다',()=>{
  const c=clock(),w=new PlayWatchdog(c.now);w.output(FRAME);w.broken();c.add(5001);expect(w.check()).toBe(true);
  w.output(FRAME);w.broken();w.output(FRAME);c.add(5001);expect(w.check()).toBe(false);
});
it('다시 연 표시는 한 번만 읽힌다',()=>{const m=new Map<string,string>(),s={getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v);},removeItem:(k:string)=>{m.delete(k);}};notePlayReopen(s);expect(takePlayReopen(s)).toBe(true);expect(takePlayReopen(s)).toBe(false);});
it('엔진 스레드가 알린 그래픽 끊김을 바로 전하고 시작 중이면 깨진 오류로 센다',()=>{
  vi.useFakeTimers();try{const d=new Diagnostics();let lost=0,stalls=0;d.onGraphicsLost=()=>{lost++;};d.onStall=()=>{stalls++;};d.begin();d.started();d.runner('print','Loading path cache...');
    d.runner('printErr','[web-engine] WebGL context lost');expect(lost).toBe(1);expect(d.notice).toContain('WebGL');vi.advanceTimersByTime(10000);expect(stalls).toBe(1);}finally{vi.useRealTimers();}
});
it('진단이 플레이 중 멈춤과 풀림을 알리고 기록을 바로 저장한다',()=>{
  vi.useFakeTimers();const store=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>{store.set(k,v);}});
  try{const d=new Diagnostics(),events:string[]=[];d.onFreeze=()=>events.push('멈춤');d.onThaw=()=>events.push('풀림');d.onStall=()=>events.push('시작 멈춤');
    d.begin();d.started();d.runner('print',FRAME);vi.advanceTimersByTime(20000);expect(events).toEqual(['멈춤']);expect(store.get('dbz-diag')).toContain('플레이 멈춤');
    d.runner('print','[WP_RESET]');expect(events).toEqual(['멈춤','풀림']);
    d.fail(new Error('RuntimeError: memory access out of bounds'));vi.advanceTimersByTime(10000);expect(events).toEqual(['멈춤','풀림','멈춤']);}
  finally{vi.unstubAllGlobals();vi.useRealTimers();}
});
