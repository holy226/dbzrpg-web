// 시작하다 엔진이 아무 출력 없이 멈추는 경우를 단계별 허용 시간으로 알아챈다.
// PC에서도 드물게 저장소를 연 직후(게임 스크립트 이전) 멈췄고, 페이지를 새로 열면 정상 시작했다.
export const START_RETRY_KEY='dbzrpg-start-retry';
export const START_RECOVERED_KEY='dbzrpg-start-recovered';
// 게임 프레임 보고가 오면 게임이 도는 중이다. 'Screen layout ready'는 첫 화면보다 앞서 나와 그 뒤의 검은 화면 멈춤을 놓친다. 플레이 중 잘못 새로 열면 저장 안 한 진행을 잃는다.
const READY=/\[WP_FRAME\]\t|\[WP_RESET\]/;
const WATCH_WINDOW=600000;
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
// 켜지는 동안 화면에 보여 줄 쉬운 말.
export function loadingText(last:string):string{
  if(!last||/Setting real canvas size|Mount OPFS/.test(last))return '엔진 준비 중';
  if(/Loading path cache/.test(last))return '게임 파일 목록 읽는 중';
  if(/Image text rendered|Card|card/.test(last))return '글자와 카드 그림 만드는 중';
  return '게임 준비 중';
}
export function quietLimitMs(last:string):number{
  // 화면 크기 줄은 엔진 스레드가 멈춰 있어도 나온다. 정상은 시작 호출 직후 저장소 연결 줄이 이어진다.
  if(!last||/Setting real canvas size/.test(last))return 30000;
  if(/Mount OPFS/.test(last))return 20000; // 정상은 1초 안에 다음 출력이 나온다.
  if(/Loading path cache/.test(last))return 180000; // 묶음 전체를 훑는 단계라 느린 기기에서 오래 걸린다.
  return 90000;
}
export class StartWatchdog{
  private active=false;private paused=false;private last='';private lastAt=0;private beganAt=0;
  private dead=false;
  patience=1; // 두 번째 시도부터 늘린다. 느린 시작을 멈춤으로 되풀이해 끊지 않는다.
  constructor(private now:()=>number=()=>Date.now()){}
  begin(){this.active=true;this.paused=this.dead=false;this.last='';this.lastAt=this.beganAt=this.now();}
  output(text:string):'ready'|undefined{
    if(!this.active)return;
    if(READY.test(text)){this.active=false;return 'ready';}
    this.last=text;this.lastAt=this.now();
  }
  pause(){this.paused=true;}
  resume(){if(this.paused){this.paused=false;this.lastAt=this.now();}}
  // 엔진이 깨진 오류다. 남은 출력만 잠깐 기다린다.
  broken(){this.dead=true;}
  // 앱이 잠들어 있던 시간은 멈춤으로 세지 않는다.
  touch(){this.lastAt=this.now();}
  stop(){this.active=false;}
  stalled(){
    if(this.active&&this.now()-this.beganAt>WATCH_WINDOW)this.active=false;
    return this.active&&!this.paused&&this.now()-this.lastAt>(this.dead?5000:quietLimitMs(this.last)*this.patience);
  }
  get lastOutput(){return this.last;}
}
// 멈출 때마다 페이지를 새로 연다. 아이폰은 사용자 동작 없이는 소리 장치가 멈춰 있고 엔진도 함께 멈추므로 시작에는 한 번 눌러야 한다.
export function noteStartStall(store:Store):number{
  const count=(Number(store.getItem(START_RETRY_KEY))||0)+1;
  store.setItem(START_RETRY_KEY,String(count));store.setItem(START_RECOVERED_KEY,'1');return count;
}
// 엔진 스레드가 죽은 오류에서 사람이 읽을 부분만 남긴다. blob 주소는 길고 매번 달라 쓸모가 없다.
export function engineErrorText(text:string):string|undefined{
  const found=text.match(/worker sent an error!\s*(?:\S*?:(\d+):)?\s*([\s\S]*)/);
  return found?`${found[2].trim()||'내용 없음'}${found[1]?` (${found[1]}번 줄)`:''}`:undefined;
}
export const START_ERROR_KEY='dbzrpg-start-error';
export function takeStartError(store:Pick<Store,'getItem'|'removeItem'>):string{const text=store.getItem(START_ERROR_KEY)??'';store.removeItem(START_ERROR_KEY);return text;}
export function startStalls(store:Pick<Store,'getItem'>):number{return Number(store.getItem(START_RETRY_KEY))||0;}
export function clearStartRetry(store:Store){store.removeItem(START_RETRY_KEY);}
export function takeStartRecovered(store:Store):number{
  const pending=store.getItem(START_RECOVERED_KEY)==='1';store.removeItem(START_RECOVERED_KEY);
  return pending?Number(store.getItem(START_RETRY_KEY))||1:0;
}
export function startRecoveredMessage(count:number){
  return count<2?'게임 엔진이 시작하다 멈춰서 새로 열었습니다. 화면을 한 번 누르면 다시 시작합니다.'
    :`게임 엔진이 또 시작하다 멈췄습니다(${count}번째). 앱을 완전히 닫았다가 다시 열어 주세요. 그래도 안 되면 아래 진단 기록을 복사해 보내 주세요.`;
}
