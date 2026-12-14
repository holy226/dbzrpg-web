export const controls = {
  up:{retro:'up',rgss:'UP',label:'↑'},down:{retro:'down',rgss:'DOWN',label:'↓'},left:{retro:'left',rgss:'LEFT',label:'←'},right:{retro:'right',rgss:'RIGHT',label:'→'},
  confirm:{retro:'a',rgss:'C',label:'A 결정'},cancel:{retro:'b',rgss:'B',label:'B 취소'},fast:{retro:'x',rgss:'A',label:'C 고속'},menu:{retro:'y',rgss:'X',label:'X 메뉴'},
  y:{retro:'l3',rgss:'Y',label:'Y'},z:{retro:'r3',rgss:'Z',label:'Z'},l:{retro:'l',rgss:'L',label:'L'},r:{retro:'r',rgss:'R',label:'R'},start:{retro:'start',rgss:'ALT',label:'시작'}
} as const;
// 표준 Gamepad API의 물리적 위치 기준. 8BitDo는 표준 모드로 연결한다.
export const gamepadButtons:Record<number,string>={0:'a',1:'b',2:'y',3:'x',4:'l',5:'r',6:'l2',7:'r2',8:'select',9:'start',10:'l3',11:'r3',12:'up',13:'down',14:'left',15:'right'};
export class InputMux {
  private sources=new Map<string,Set<string>>();
  constructor(private send:(button:string,down:boolean)=>void){}
  set(source:string,button:string,down:boolean){const old=this.sources.get(button)??new Set<string>();const before=old.size;if(down)old.add(source);else old.delete(source);this.sources.set(button,old);if(!before && old.size)this.send(button,true);if(before && !old.size)this.send(button,false);}
  clear(){for(const [b,s] of this.sources)if(s.size)this.send(b,false);this.sources.clear();}
}
// 한 프레임보다 짧은 탭도 코어가 읽도록 최소 입력 시간을 보장한다.
export class TouchPulse {
  private active=new Map<number,{button:string;time:number;timer?:ReturnType<typeof setTimeout>}>();
  constructor(private send:(id:number,button:string,down:boolean)=>void){}
  down(id:number,button:string){this.release(id);this.active.set(id,{button,time:Date.now()});this.send(id,button,true);}
  up(id:number){const state=this.active.get(id);if(!state||state.timer)return;const delay=Math.max(0,80-(Date.now()-state.time));if(delay)state.timer=setTimeout(()=>this.release(id),delay);else this.release(id);}
  private release(id:number){const state=this.active.get(id);if(!state)return;clearTimeout(state.timer);this.send(id,state.button,false);this.active.delete(id);}
  cancel(){for(const id of this.active.keys())this.release(id);}
}
export function bindControls(root:HTMLElement, mux:InputMux, status:(text:string)=>void){
  const pulse=new TouchPulse((id,b,d)=>mux.set('touch:'+id,b,d));
  for(const el of root.querySelectorAll<HTMLButtonElement>('[data-control]')){
    const c=controls[el.dataset.control as keyof typeof controls];
    el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);pulse.down(e.pointerId,c.retro);el.classList.add('pressed');});
    const release=(e:PointerEvent)=>{pulse.up(e.pointerId);el.classList.remove('pressed');};
    el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release);el.addEventListener('lostpointercapture',release);
  }
  let raf=0; const poll=()=>{const pads=navigator.getGamepads?.()??[];let label='';for(let i=0;i<4;i++){const p=pads[i];if(p)label=p.mapping==='standard'?'게임패드 연결됨':'게임패드: 표준 모드로 연결하세요';for(const [n,b]of Object.entries(gamepadButtons))mux.set('pad:'+i,b,!!p && p.mapping==='standard' && !!p.buttons[+n]?.pressed);for(const [b,a,sign]of [['left',0,-1],['right',0,1],['up',1,-1],['down',1,1]]as const)mux.set('axis:'+i,b,!!p && p.mapping==='standard' && (p.axes[a]??0)*sign>0.5);}status(label);raf=requestAnimationFrame(poll);};raf=requestAnimationFrame(poll);
  const clear=()=>{pulse.cancel();mux.clear();root.querySelectorAll('.pressed').forEach(e=>e.classList.remove('pressed'));};
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);clear();}else{cancelAnimationFrame(raf);raf=requestAnimationFrame(poll);}});
}
