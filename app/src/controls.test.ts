import {it,expect,vi} from 'vitest';
import {directionsAt,DirectionSlide,InputMux,controls,syncGamepads} from './controls';

it('B와 START의 같은 취소 입력은 마지막 물리 버튼을 놓을 때 해제하며 연결 해제도 정리한다',()=>{
  const events:unknown[]=[];const mux=new InputMux((b,d)=>events.push([b,d]));
  const pad={mapping:'standard' as const,buttons:Array.from({length:16},()=>({pressed:false,touched:false,value:0})),axes:[0,0]};
  (pad.buttons[0] as {pressed:boolean}).pressed=true;expect(syncGamepads([pad],mux).connected).toBe(true);
  (pad.buttons[9] as {pressed:boolean}).pressed=true;syncGamepads([pad],mux);
  (pad.buttons[0] as {pressed:boolean}).pressed=false;syncGamepads([pad],mux);expect(events).toEqual([['b',true]]);
  syncGamepads([],mux);expect(events).toEqual([['b',true],['b',false]]);
});
it('비표준 패드는 가상 패드를 숨기거나 게임 입력을 보내지 않는다',()=>{
  const events:unknown[]=[];const mux=new InputMux((b,d)=>events.push([b,d]));
  expect(syncGamepads([{mapping:'',buttons:[{pressed:true,touched:true,value:1}],axes:[1,1]}],mux).connected).toBe(false);expect(events).toEqual([]);
});

it.each([[1,'a'],[0,'b'],[3,'y'],[2,'l3'],[4,'l'],[5,'r'],[6,'x'],[7,'r3'],[8,'r3'],[9,'b'],[12,'up'],[13,'down'],[14,'left'],[15,'right']])('FlipPad 물리 버튼 %s는 지정된 RGSS 입력을 전달한다', (index,want)=>{
  const events:unknown[]=[];const mux=new InputMux((b,d)=>events.push([b,d]));
  const pad={mapping:'standard' as const,buttons:Array.from({length:16},(_,i)=>({pressed:i===index,touched:i===index,value:i===index?1:0})),axes:[0,0]};
  syncGamepads([pad],mux);syncGamepads([],mux);
  expect(events).toEqual([[want,true],[want,false]]);
});
it('START는 취소, SELECT는 보조 Z이며 결정으로 오작동하지 않는다',()=>{
  expect(controls.start.retro).toBe('b');
  expect(controls.select.retro).toBe('r3');
});

const rect={left:10,top:20,width:180,height:180};
it('방향 버튼 안의 모서리 탭도 표시된 한 방향만 보내며 버튼 밖 슬라이드는 대각선을 유지한다',()=>{
  const origin={direction:'down' as const,rect:{left:70,top:140,width:60,height:60}};
  expect(directionsAt(127,143,rect,origin)).toEqual(['down']);
  expect(directionsAt(160,150,rect,origin)).toEqual(['down','right']);
});
it('방향 영역의 빈틈과 모서리도 8방향으로 처리하고 중심은 중립이다',()=>{
  expect(directionsAt(100,30,rect)).toEqual(['up']);
  expect(directionsAt(180,30,rect)).toEqual(['up','right']);
  expect(directionsAt(180,110,rect)).toEqual(['right']);
  expect(directionsAt(180,190,rect)).toEqual(['down','right']);
  expect(directionsAt(100,190,rect)).toEqual(['down']);
  expect(directionsAt(20,190,rect)).toEqual(['down','left']);
  expect(directionsAt(20,110,rect)).toEqual(['left']);
  expect(directionsAt(20,30,rect)).toEqual(['up','left']);
  expect(directionsAt(100,110,rect)).toEqual([]);
});
it('한 손가락 미끄러짐은 이전 방향을 즉시 해제하고 대각선과 중립으로 바뀐다',()=>{
  const events:string[]=[];const mux=new InputMux((b,d)=>events.push(`${b}:${d}`));
  const slide=new DirectionSlide((id,b,d)=>mux.set('touch:'+id,b,d));
  slide.move(1,['left']);slide.move(1,['up','right']);slide.move(1,['up','right']);slide.move(1,[]);slide.up(1);
  expect(events).toEqual(['left:true','left:false','up:true','right:true','up:false','right:false']);
});
it('두 손가락과 물리 패드의 같은 방향을 조기 해제하지 않고 취소 때 모두 해제한다',()=>{
  const events:string[]=[];const mux=new InputMux((b,d)=>events.push(`${b}:${d}`));
  const slide=new DirectionSlide((id,b,d)=>mux.set('touch:'+id,b,d));
  slide.move(1,['right']);slide.move(2,['right','down']);slide.up(1);expect(events).toEqual(['right:true','down:true']);
  mux.set('pad:0','right',true);slide.cancel();expect(events).toEqual(['right:true','down:true','down:false']);
  mux.clear();expect(events.at(-1)).toBe('right:false');
});
it('짧은 방향 탭은 80ms 유지하지만 방향 전환과 취소는 즉시 반영한다',()=>{
  vi.useFakeTimers();
  try{
    const events:string[]=[];const slide=new DirectionSlide((id,b,d)=>events.push(`${id}:${b}:${d}`));
    slide.move(1,['down']);vi.advanceTimersByTime(5);slide.up(1);
    expect(events).toEqual(['1:down:true']);vi.advanceTimersByTime(74);expect(events).toHaveLength(1);
    vi.advanceTimersByTime(1);expect(events.at(-1)).toBe('1:down:false');
    slide.move(2,['left']);slide.move(2,['right']);expect(events.slice(-3)).toEqual(['2:left:true','2:left:false','2:right:true']);
    slide.up(2);slide.cancel();expect(events.at(-1)).toBe('2:right:false');vi.runAllTimers();expect(events.filter(e=>e==='2:right:false')).toHaveLength(1);
  }finally{vi.useRealTimers();}
});
