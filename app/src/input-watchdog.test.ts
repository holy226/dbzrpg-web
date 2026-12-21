import {expect,it,vi} from 'vitest';
import {InputWatchdog} from './input-watchdog';
import {Diagnostics} from './diagnostics';
const setup=()=>{let t=0;const w=new InputWatchdog(()=>t);
  // 2초 구간 안에서 n번 누른 뒤 게임이 입력을 읽은 횟수를 보고한다.
  const round=(n:number,polls=120)=>{t+=500;for(let i=0;i<n;i++){w.press();t+=300;}t+=2000-500-n*300;return w.output('[mkxp-z stdout] [WP_POLL]\t'+polls+'\t120');};
  return {w,round,add:(ms:number)=>{t+=ms;}};};
it('세 번 눌러도 닿지 않으면 먼저 되살리고 그래도 안 되면 알린다',()=>{
  const {round}=setup();expect(round(2)).toBeUndefined();expect(round(1)).toBe('recover');expect(round(3)).toBe('dead');expect(round(3)).toBeUndefined();
});
it('한 번이라도 닿으면 처음부터 다시 센다',()=>{
  const {w,round}=setup();round(2);expect(w.output('[WP_KEY]')).toBeUndefined();expect(round(2)).toBeUndefined();
  expect(round(3)).toBe('recover');expect(w.output('[WP_KEY]')).toBe('ok');expect(round(3)).toBe('recover');
});
it('게임이 입력을 읽지 않는 연출 중에 누른 것은 세지 않는다',()=>{const {round}=setup();for(let i=0;i<5;i++)expect(round(4,i%2?5:90)).toBeUndefined();});
it('장면이 바뀌면 그 전에 누른 것은 세지 않는다',()=>{const {w,add}=setup();for(let i=0;i<3;i++)w.press();w.output('[WP_RESET]');add(1000);expect(w.output('[WP_POLL]\t120\t120')).toBeUndefined();});
it('방금 누른 것은 다음 보고까지 기다리고 오래된 것은 버린다',()=>{
  const {w,add}=setup();for(let i=0;i<3;i++)w.press();expect(w.output('[WP_POLL]\t120\t120')).toBeUndefined();add(2000);expect(w.output('[WP_POLL]\t120\t120')).toBe('recover');
  for(let i=0;i<3;i++)w.press();add(3000);expect(w.output('[WP_POLL]\t120\t120')).toBeUndefined();
});
it('진단이 입력 끊김을 전하고 정상 입력 신호는 기록에 쌓지 않는다',()=>{
  vi.useFakeTimers();try{const d=new Diagnostics(),events:string[]=[];d.onInputLost=s=>events.push(s);d.begin();d.started();
    for(let k=0;k<2;k++){for(let i=0;i<3;i++)d.input.press();vi.advanceTimersByTime(2000);d.runner('print','[libretro INFO] [mkxp-z stdout] [WP_POLL]\t120\t120');}
    d.runner('print','[libretro INFO] [mkxp-z stdout] [WP_KEY]');expect(events).toEqual(['recover','dead','ok']);
    expect(d.text()).toContain('입력 끊김');expect(d.text()).not.toContain('WP_POLL');expect(d.text()).not.toContain('WP_KEY');}finally{vi.useRealTimers();}
});
