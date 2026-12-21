// 누른 버튼이 게임까지 닿았는지 게임이 보내는 확인으로 센다. 게임이 입력을 읽지 않는 연출 중의 누름은 세지 않는다.
const KEY=/\[WP_KEY\]/,POLL=/\[WP_POLL\]\t(\d+)\t(\d+)/;
const WINDOW=2400,SETTLE=300,MIN_FRAMES=20,MISSES=3;
export class InputWatchdog{
  private pending:number[]=[];private misses=0;private level=0;
  constructor(private now:()=>number=()=>Date.now()){}
  reset(){this.pending=[];this.misses=this.level=0;}
  press(){this.pending.push(this.now());if(this.pending.length>20)this.pending.shift();}
  // recover: 조용히 되살려 본다. dead: 되살린 뒤에도 닿지 않는다. ok: 다시 닿았다.
  output(text:string):'recover'|'dead'|'ok'|undefined{
    if(KEY.test(text)){const troubled=this.level>0;this.reset();return troubled?'ok':undefined;}
    if(text.includes('[WP_RESET]')){this.pending=[];return;}
    const poll=text.match(POLL);if(!poll)return;
    const now=this.now(),frames=Number(poll[2]);
    // 연출처럼 화면만 그리고 입력을 읽지 않은 때가 섞인 구간은 판단하지 않는다.
    const reading=frames>=MIN_FRAMES&&Number(poll[1])>=frames*0.9;
    this.pending=this.pending.filter(at=>{
      if(now-at<SETTLE)return true;
      if(reading&&now-at<=WINDOW)this.misses++;
      return false;
    });
    if(this.misses<MISSES)return;
    this.misses=0;this.level++;
    if(this.level===1)return 'recover';
    if(this.level===2)return 'dead';
  }
}
