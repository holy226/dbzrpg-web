// 플레이 중 게임 화면 갱신이 끊기는 것을 알아챈다. 잘못 보면 진행을 잃으므로 스스로 다시 열지 않고 알리기만 한다.
export const PLAY_REOPENED_KEY='dbzrpg-play-reopened';
const FRAME=/\[WP_FRAME\]\t/,ALIVE=/\[WP_FRAME\]\t|\[WP_RESET\]/;
// 게임은 2초마다 갱신 보고를 보낸다. 장면을 읽는 동안에는 몇 초씩 끊길 수 있다.
const QUIET=15000,BROKEN_QUIET=5000;
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export class PlayWatchdog{
  private armed=false;private paused=false;private dead=false;private frozen=false;private lastAt=0;
  constructor(private now:()=>number=()=>Date.now()){}
  reset(){this.armed=this.paused=this.dead=this.frozen=false;}
  // 갱신 보고가 한 번이라도 온 뒤부터 감시한다. 보고가 없는 옛 게임 묶음에서는 아무것도 하지 않는다.
  output(text:string):'thawed'|undefined{
    if(FRAME.test(text))this.armed=true;
    this.lastAt=this.now();
    if(!ALIVE.test(text))return;
    this.dead=false;
    if(this.frozen){this.frozen=false;return 'thawed';}
  }
  broken(){this.dead=true;}
  pause(){this.paused=true;}
  resume(){if(this.paused){this.paused=false;this.lastAt=this.now();}}
  touch(){this.lastAt=this.now();}
  // 더 기다리기를 고르면 처음부터 다시 센다.
  wait(){this.frozen=false;this.lastAt=this.now();}
  // 멈춤 한 번에 한 번만 참이다.
  check(){
    if(!this.armed||this.paused||this.frozen||this.now()-this.lastAt<=(this.dead?BROKEN_QUIET:QUIET))return false;
    return this.frozen=true;
  }
}
export function notePlayReopen(store:Pick<Store,'setItem'>){store.setItem(PLAY_REOPENED_KEY,'1');}
export function takePlayReopen(store:Pick<Store,'getItem'|'removeItem'>){const pending=store.getItem(PLAY_REOPENED_KEY)==='1';store.removeItem(PLAY_REOPENED_KEY);return pending;}
