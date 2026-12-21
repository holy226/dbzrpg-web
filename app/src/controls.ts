export const controls = {
  up:{retro:'up',rgss:'UP',label:'↑'},down:{retro:'down',rgss:'DOWN',label:'↓'},left:{retro:'left',rgss:'LEFT',label:'←'},right:{retro:'right',rgss:'RIGHT',label:'→'},
  confirm:{retro:'a',rgss:'C',label:'결정'},cancel:{retro:'b',rgss:'B',label:'취소/메뉴'},fast:{retro:'x',rgss:'A',label:'대시'},menu:{retro:'y',rgss:'X',label:'스카우터·정보(X)'},
  y:{retro:'l3',rgss:'Y',label:'전환'},z:{retro:'r3',rgss:'Z',label:'보조'},l:{retro:'l',rgss:'L',label:'이전'},r:{retro:'r',rgss:'R',label:'다음'},start:{retro:'b',rgss:'B',label:'취소/메뉴'},select:{retro:'r3',rgss:'Z',label:'보조'}
} as const;
// local/runner-src/mkxp-z/src/input/input-retro.cpp의 RGSS→RetroPad 기본 대응과 일치한다.
// 표준 Gamepad API의 물리적 위치 기준. 8BitDo는 표준 모드로 연결한다.
export const gamepadButtons:Record<number,string>={0:'b',1:'a',2:'l3',3:'y',4:'l',5:'r',6:'x',7:'r3',8:'r3',9:'b',10:'l3',11:'r3',12:'up',13:'down',14:'left',15:'right'};
export class InputMux {
  private sources=new Map<string,Set<string>>();
  constructor(private send:(button:string,down:boolean)=>void){}
  set(source:string,button:string,down:boolean){const old=this.sources.get(button)??new Set<string>();const before=old.size;if(down)old.add(source);else old.delete(source);this.sources.set(button,old);if(!before && old.size)this.send(button,true);if(before && !old.size)this.send(button,false);}
  clear(){for(const [b,s] of this.sources)if(s.size)this.send(b,false);this.sources.clear();}
}
export function syncGamepads(pads:readonly (Pick<Gamepad,'mapping'|'buttons'|'axes'>|null)[],mux:InputMux){
  let label='',connected=false;
  for(let i=0;i<4;i++){
    const p=pads[i],standard=p?.mapping==='standard';
    if(p){if(standard)connected=true;label=standard?'게임패드 연결됨':'게임패드: 표준 모드로 연결하세요';}
    // B/START, R2/SELECT처럼 같은 기능도 물리 버튼별로 해제해야 한다.
    for(const [n,b]of Object.entries(gamepadButtons))mux.set(`pad:${i}:${n}`,b,!!standard&&!!p?.buttons[+n]?.pressed);
    for(const [b,a,sign]of [['left',0,-1],['right',0,1],['up',1,-1],['down',1,1]]as const)mux.set(`axis:${i}:${b}`,b,!!standard&&(p?.axes[a]??0)*sign>0.5);
  }
  return {label,connected};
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

type Direction='up'|'down'|'left'|'right';
type PadRect={left:number;top:number;width:number;height:number};
type DirectionOrigin={direction:Direction;rect:PadRect};
export function directionsAt(x:number,y:number,rect:PadRect,origin?:DirectionOrigin):Direction[]{
  // 버튼 모서리도 그 버튼의 방향이다. 버튼 밖으로 미끄러질 때만 8방향 각도를 쓴다.
  if(origin){const r=origin.rect;if(x>=r.left&&x<=r.left+r.width&&y>=r.top&&y<=r.top+r.height)return [origin.direction];}
  if(!rect.width||!rect.height)return [];
  const dx=(x-rect.left)/rect.width*2-1,dy=(y-rect.top)/rect.height*2-1;
  if(Math.hypot(dx,dy)<0.2)return [];
  const result:Direction[]=[];
  // 45도 대각선 구간을 포함하는 8방향. 버튼 사이와 바깥으로 미끄러져도 입력을 유지한다.
  if(Math.abs(dy)>=Math.abs(dx)*0.4142)result.push(dy<0?'up':'down');
  if(Math.abs(dx)>=Math.abs(dy)*0.4142)result.push(dx<0?'left':'right');
  return result;
}
export class DirectionSlide {
  private active=new Map<number,Set<Direction>>();
  private changed=new Map<number,number>();
  private pending=new Map<number,ReturnType<typeof setTimeout>>();
  constructor(private send:(id:number,button:Direction,down:boolean)=>void){}
  move(id:number,directions:Direction[]){
    if(this.pending.has(id))this.release(id);
    const old=this.active.get(id)??new Set<Direction>(),next=new Set(directions);
    for(const b of old)if(!next.has(b))this.send(id,b,false);
    for(const b of next)if(!old.has(b))this.send(id,b,true);
    if(old.size!==next.size||[...old].some(b=>!next.has(b)))this.changed.set(id,Date.now());
    this.active.set(id,next);
  }
  up(id:number,immediate=false){
    if(immediate){this.release(id);return;}
    if(this.pending.has(id))return;
    // 정상 손가락 해제만 최소 80ms를 보장한다. 미끄러짐·취소는 즉시 반영한다.
    const delay=this.active.get(id)?.size?Math.max(0,80-(Date.now()-(this.changed.get(id)??0))):0;
    if(delay)this.pending.set(id,setTimeout(()=>this.release(id),delay));else this.release(id);
  }
  private release(id:number){
    clearTimeout(this.pending.get(id));this.pending.delete(id);
    for(const b of this.active.get(id)??[])this.send(id,b,false);
    this.active.delete(id);this.changed.delete(id);
  }
  cancel(){for(const id of this.active.keys())this.release(id);}
}
export function bindControls(root:HTMLElement, mux:InputMux, status:(text:string,connected:boolean)=>void){
  const vibrate=()=>{try{navigator.vibrate?.(8);}catch{/* 진동 미지원 환경도 입력은 유지한다. */}};
  const held=new Map<string,Set<number>>();
  const send=(id:number,b:string,d:boolean)=>{
    mux.set('touch:'+id,b,d);
    const ids=held.get(b)??new Set<number>();if(d)ids.add(id);else ids.delete(id);held.set(b,ids);
    // 방향키만 기능 기준으로 눌림 표시(미끄러뜨리기). 나머지는 실제로 누른 버튼만 표시한다.
    for(const el of root.querySelectorAll<HTMLButtonElement>('.dpad [data-control]')){
      if(controls[el.dataset.control as keyof typeof controls].retro===b){el.classList.toggle('pressed',ids.size>0);el.setAttribute('aria-pressed',String(ids.size>0));}
    }
    if(d)vibrate();
  };
  const owners:Set<number>[]=[];
  const pulse=new TouchPulse(send),slide=new DirectionSlide(send);
  const dpad=root.querySelector<HTMLElement>('.dpad')!,pointers=new Set<number>(),origins=new Map<number,DirectionOrigin>();
  const move=(e:PointerEvent)=>{e.preventDefault();slide.move(e.pointerId,directionsAt(e.clientX,e.clientY,dpad.getBoundingClientRect(),origins.get(e.pointerId)));};
  dpad.addEventListener('pointerdown',e=>{
    if(pointers.has(e.pointerId))return;
    const button=(e.target as Element).closest<HTMLElement>('[data-control]');
    const direction=button?.dataset.control as Direction|undefined;
    if(button&&direction&&['up','down','left','right'].includes(direction))origins.set(e.pointerId,{direction,rect:button.getBoundingClientRect()});
    pointers.add(e.pointerId);dpad.setPointerCapture(e.pointerId);move(e);
  });
  dpad.addEventListener('pointermove',e=>{if(pointers.has(e.pointerId))move(e);});
  dpad.addEventListener('pointerup',e=>{origins.delete(e.pointerId);if(pointers.delete(e.pointerId))slide.up(e.pointerId);});
  const cancel=(e:PointerEvent)=>{origins.delete(e.pointerId);if(pointers.delete(e.pointerId))slide.up(e.pointerId,true);};
  dpad.addEventListener('pointercancel',cancel);dpad.addEventListener('lostpointercapture',cancel);
  for(const el of root.querySelectorAll<HTMLButtonElement>('[data-control]')){
    if(dpad.contains(el))continue;
    const c=controls[el.dataset.control as keyof typeof controls];
    const own=new Set<number>();owners.push(own);
    const mark=()=>{el.classList.toggle('pressed',own.size>0);el.setAttribute('aria-pressed',String(own.size>0));};
    el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);own.add(e.pointerId);mark();pulse.down(e.pointerId,c.retro);});
    const release=(e:PointerEvent)=>{own.delete(e.pointerId);mark();pulse.up(e.pointerId);};
    el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release);el.addEventListener('lostpointercapture',release);
  }
  let connected=false,raf=0; const poll=()=>{const next=syncGamepads(navigator.getGamepads?.()??[],mux);if(next.connected&&!connected){pulse.cancel();slide.cancel();pointers.clear();origins.clear();}connected=next.connected;status(next.label,connected);raf=requestAnimationFrame(poll);};raf=requestAnimationFrame(poll);
  const clear=()=>{pulse.cancel();slide.cancel();pointers.clear();origins.clear();held.clear();mux.clear();owners.forEach(own=>own.clear());root.querySelectorAll('.pressed').forEach(e=>{e.classList.remove('pressed');e.setAttribute('aria-pressed','false');});};
  // 첫 손가락이 새로 닿았다면 남아 있는 다른 손가락은 없다. 놓친 해제 때문에 버튼이 눌린 채 굳는 것을 푼다.
  root.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.isPrimary&&[...held.values()].some(ids=>ids.size))clear();},{capture:true});
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);clear();}else{cancelAnimationFrame(raf);raf=requestAnimationFrame(poll);}});
}
