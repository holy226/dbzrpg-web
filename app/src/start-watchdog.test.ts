import {expect,it} from 'vitest';
import {StartWatchdog,startStalls,loadingText,engineErrorText,noteStartStall,clearStartRetry,takeStartRecovered,startRecoveredMessage,START_RETRY_KEY,START_RECOVERED_KEY} from './start-watchdog';
const memory=()=>{const m=new Map<string,string>();return {getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v);},removeItem:(k:string)=>{m.delete(k);},m};};
const clock=()=>{let t=0;return {now:()=>t,add:(ms:number)=>{t+=ms;}};};
it('저장소를 연 직후 20초 넘게 출력이 없으면 멈춤으로 본다',()=>{
  const c=clock(),w=new StartWatchdog(c.now);w.begin();
  w.output('[OPFS] Mount OPFS at /nostalgist/persistent');c.add(20000);expect(w.stalled()).toBe(false);
  c.add(1);expect(w.stalled()).toBe(true);
});
it('경로 캐시처럼 원래 오래 걸리는 단계는 기다린다',()=>{
  const c=clock(),w=new StartWatchdog(c.now);w.begin();
  w.output('[INFO] === Build ===');w.output('[mkxp-z @ ../src/util/debugwriter.h:67] Loading path cache... ');
  c.add(120000);expect(w.stalled()).toBe(false);c.add(60001);expect(w.stalled()).toBe(true);
});
it('그 밖의 단계는 90초까지 기다리고 출력이 오면 다시 센다',()=>{
  const c=clock(),w=new StartWatchdog(c.now);w.begin();
  w.output('=== Build ===');c.add(89000);expect(w.stalled()).toBe(false);w.output('RGSS version 2');c.add(89000);expect(w.stalled()).toBe(false);
  c.add(1001);expect(w.stalled()).toBe(true);
});
it('화면 배치 준비 뒤에도 첫 화면이 나올 때까지는 감시한다',()=>{
  const c=clock(),w=new StartWatchdog(c.now);w.begin();w.output('[OPFS] Mount OPFS at /nostalgist/persistent');
  expect(w.output('[web-patch] Screen layout ready: item=640x480 help=112')).toBeUndefined();c.add(90001);expect(w.stalled()).toBe(true);
  expect(w.output('[WP_RESET]')).toBe('ready');c.add(90001);expect(w.stalled()).toBe(false);
});
it('일시정지 동안은 멈춤으로 보지 않고 재개 시점부터 다시 센다',()=>{
  const c=clock(),w=new StartWatchdog(c.now);w.begin();w.output('[OPFS] Mount OPFS at /nostalgist/persistent');
  w.pause();c.add(60000);expect(w.stalled()).toBe(false);w.resume();c.add(20000);expect(w.stalled()).toBe(false);c.add(1);expect(w.stalled()).toBe(true);
});
it('멈춤은 한 번만 알린다',()=>{
  const c=clock(),w=new StartWatchdog(c.now);w.begin();w.output('[OPFS] Mount OPFS at /nostalgist/persistent');c.add(30000);
  expect(w.stalled()).toBe(true);w.stop();expect(w.stalled()).toBe(false);
});
it('멈출 때마다 횟수를 세고 다시 연 뒤 한 번만 알려 주며 성공하면 초기화한다',()=>{
  const s=memory();expect(takeStartRecovered(s)).toBe(0);
  expect(noteStartStall(s)).toBe(1);expect(s.m.get(START_RECOVERED_KEY)).toBe('1');expect(takeStartRecovered(s)).toBe(1);expect(takeStartRecovered(s)).toBe(0);
  expect(noteStartStall(s)).toBe(2);expect(takeStartRecovered(s)).toBe(2);
  clearStartRetry(s);expect(s.m.has(START_RETRY_KEY)).toBe(false);expect(noteStartStall(s)).toBe(1);
});
it('다시 연 뒤 안내는 첫 멈춤과 반복 멈춤을 구분한다',()=>{
  expect(startRecoveredMessage(1)).toContain('화면을 한 번 누르면');
  expect(startRecoveredMessage(2)).toContain('완전히 닫았다가');expect(startRecoveredMessage(2)).toContain('진단 기록');
});
it('게임 프레임 보고가 한 번이라도 오면 실행 중으로 보고 감시를 끈다',()=>{
  const c=clock(),w=new StartWatchdog(c.now);w.begin();w.output('[OPFS] Mount OPFS at /nostalgist/persistent');
  expect(w.output('[mkxp-z stdout] [WP_FRAME]\t60\t2000\tScene_Map')).toBe('ready');c.add(3600000);expect(w.stalled()).toBe(false);
});
it('시작했는데 출력이 하나도 없으면 30초 뒤 멈춤으로 본다',()=>{
  const c=clock(),w=new StartWatchdog(c.now);w.begin();c.add(30000);expect(w.stalled()).toBe(false);c.add(1);expect(w.stalled()).toBe(true);
  w.begin();w.output('[INFO] Setting real canvas size: 1280 x 960');c.add(30001);expect(w.stalled()).toBe(true);
});
it('두 번째 시도는 느린 시작일 수 있어 두 배로 기다린다',()=>{
  const c=clock(),w=new StartWatchdog(c.now);w.patience=2;w.begin();c.add(60000);expect(w.stalled()).toBe(false);c.add(1);expect(w.stalled()).toBe(true);
});
it('엔진이 깨진 오류 뒤에는 5초만 기다리고 앱이 잠든 시간은 세지 않는다',()=>{
  const c=clock(),w=new StartWatchdog(c.now);w.begin();w.output('Loading path cache...');w.broken();c.add(5001);expect(w.stalled()).toBe(true);
  w.begin();w.output('Loading path cache...');c.add(100000);w.touch();c.add(100000);expect(w.stalled()).toBe(false);
});
it('멈춘 횟수를 지우지 않고 읽는다',()=>{const s=memory();expect(startStalls(s)).toBe(0);noteStartStall(s);expect(startStalls(s)).toBe(1);expect(startStalls(s)).toBe(1);});
it('시작 뒤 10분이 지나면 어떤 단계든 감시를 끈다',()=>{
  const c=clock(),w=new StartWatchdog(c.now);w.begin();
  for(let i=0;i<12;i++){c.add(55000);w.output('긴 시작 단계 '+i);}
  c.add(95000);expect(w.stalled()).toBe(false);
});
it('켜지는 단계를 쉬운 말로 알려 준다',()=>{
  expect(loadingText('')).toBe('엔진 준비 중');expect(loadingText('Loading path cache...')).toContain('목록');expect(loadingText('[web-patch] Image text rendered: 文字')).toContain('글자');expect(loadingText('RGSS version 2')).toBe('게임 준비 중');
});
it('엔진 스레드 오류에서 주소를 빼고 내용과 줄 번호만 남긴다',()=>{
  expect(engineErrorText('worker sent an error! blob:https://a.b/3360-6797:9: RangeError: Maximum call stack size exceeded.')).toBe('RangeError: Maximum call stack size exceeded. (9번 줄)');
  expect(engineErrorText('worker sent an error! undefined:undefined: undefined')).toContain('undefined');expect(engineErrorText('worker sent an error!')).toBe('내용 없음');expect(engineErrorText('정상 출력')).toBeUndefined();
});
