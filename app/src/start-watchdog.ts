// 시작하다 엔진이 아무 출력 없이 멈추는 경우를 단계별 허용 시간으로 알아챈다.
// PC에서도 드물게 저장소를 연 직후(게임 스크립트 이전) 멈췄고, 페이지를 새로 열면 정상 시작했다.
export const START_RETRY_KEY='dbzrpg-start-retry';
export const START_RECOVERED_KEY='dbzrpg-start-recovered';
// 타이틀 준비 표시나 게임 프레임 보고가 오면 게임이 도는 중이다. 플레이 중 잘못 새로 열면 저장 안 한 진행을 잃는다.
const READY=/Screen layout ready|\[WP_FRAME\]\t/;
const WATCH_WINDOW=600000;
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export function quietLimitMs(last:string):number{
  if(/Mount OPFS/.test(last))return 20000; // 정상은 1초 안에 다음 출력이 나온다.
  if(/Loading path cache/.test(last))return 180000; // 묶음 전체를 훑는 단계라 느린 기기에서 오래 걸린다.
  return 90000;
}
export class StartWatchdog{
  private active=false;private paused=false;private last='';private lastAt=0;private beganAt=0;
  constructor(private now:()=>number=()=>Date.now()){}
  begin(){this.active=true;this.paused=false;this.last='';this.lastAt=this.beganAt=this.now();}
  output(text:string):'ready'|undefined{
    if(!this.active)return;
    if(READY.test(text)){this.active=false;return 'ready';}
    this.last=text;this.lastAt=this.now();
  }
  pause(){this.paused=true;}
  resume(){if(this.paused){this.paused=false;this.lastAt=this.now();}}
  stop(){this.active=false;}
  stalled(){
    if(this.active&&this.now()-this.beganAt>WATCH_WINDOW)this.active=false;
    return this.active&&!this.paused&&this.now()-this.lastAt>quietLimitMs(this.last);
  }
  get lastOutput(){return this.last;}
}
// 멈출 때마다 페이지를 새로 연다. 자동 시작은 하지 않으므로 다시 열기가 되풀이되지 않는다.
export function noteStartStall(store:Store):number{
  const count=(Number(store.getItem(START_RETRY_KEY))||0)+1;
  store.setItem(START_RETRY_KEY,String(count));store.setItem(START_RECOVERED_KEY,'1');return count;
}
export function clearStartRetry(store:Store){store.removeItem(START_RETRY_KEY);}
export function takeStartRecovered(store:Store):number{
  const pending=store.getItem(START_RECOVERED_KEY)==='1';store.removeItem(START_RECOVERED_KEY);
  return pending?Number(store.getItem(START_RETRY_KEY))||1:0;
}
export function startRecoveredMessage(count:number){
  return count<2?'게임 엔진이 시작하다 멈춰서 실행 환경을 새로 열었습니다. 「게임 시작」을 다시 눌러 주세요.'
    :`게임 엔진이 또 시작하다 멈췄습니다(${count}번째). 앱을 완전히 닫았다가 다시 열어 주세요. 그래도 안 되면 진단 기록을 복사해 보내 주세요.`;
}
