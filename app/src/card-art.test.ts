import {expect,it} from 'vitest';
import {cardRegions,scale2x,cardValue,restoreCardFrames,zLogoPolygons,CARD_KANJI,cardKanjiAt,eraseKanjiInk,cardFaceLayout,SIDE_LINE} from './card-art';
it('Z는 각진 굵은 Z에 명조 꼬리(위 획 왼쪽 아래, 아래 획 오른쪽 위)를 붙인 180도 대칭 윤곽선이다',()=>{
  const z=zLogoPolygons();expect(z).toHaveLength(1);expect(z[0].color).toBe('#000000');
  const P=z[0].points,key=(x:number,y:number)=>`${Math.round(x*10)},${Math.round(y*10)}`,set=new Set(P.map(([x,y])=>key(x,y)));
  for(const [x,y]of P){expect(set.has(key(16-x,16-y))).toBe(true);expect(x>=0&&x<=16&&y>=0&&y<=16).toBe(true);}
  expect(set.has(key(1,1))&&set.has(key(15,1))&&set.has(key(15,15))&&set.has(key(1,15))).toBe(true);
  expect(set.has(key(1,6.8))&&set.has(key(15,9.2))).toBe(true);
});
it('프레임의 원본 볼과 외곽선을 지우고 반대쪽 배경·선을 복원한다',()=>{
  const w=1600,p=new Uint32Array(w*464).fill(0xfff04090);
  const at=(x:number,y:number)=>y*w+x;
  p[at(14,100)]=0xff000000;p[at(15,100)]=0xff3078ff;p[at(16,100)]=0xff000000;
  p[at(48,100)]=0xffa0d8ff;
  const clean=restoreCardFrames(p,w);
  expect(clean[at(15,100)]).toBe(0xffa0d8ff);
  expect(clean[at(14,100)]).toBe(0xfff04090);
  expect(p[at(15,100)]).toBe(0xff3078ff);
  expect(clean[at(200,200)]).toBe(p[at(200,200)]);
});
it('모든 스킨의 공격·방어 칸을 0~7에서 1~7,Z로 매핑한다',()=>{
  for(let skin=1;skin<=8;skin++)for(const attack of [true,false]){
    const cells=cardRegions(skin,attack);expect(cells).toHaveLength(8);
    expect(cells.map(c=>c.value)).toEqual(['1','2','3','4','5','6','7','Z']);
    expect(new Set(cells.map(c=>`${c.x},${c.y}`)).size).toBe(8);
  }
  expect(cardValue(7)).toBe('Z');expect(()=>cardValue(8)).toThrow();
  expect(cardRegions(3,true)[7]).toEqual({x:224,y:272,w:32,h:32,value:'Z'});
  expect(cardRegions(6,false)[7]).toEqual({x:422,y:420,w:24,h:20,value:'Z'});
  expect(cardRegions(8,true)[7]).toEqual({x:866,y:400,w:28,h:24,value:'Z'});
});
it('대각 경계는 원본 팔레트를 유지하면서 계단 모서리만 보간한다',()=>{
  const out=scale2x(new Uint32Array([0,1,0,1,1,0,0,0,0]),3,3);
  expect([out[14],out[15],out[20],out[21]]).toEqual([1,1,1,0]);
});
it('Scale2x는 단색·투명 픽셀과 원본 크기를 보존한다',()=>{
  const p=new Uint32Array([0,0,0,0,0xff112233,0,0,0,0]);
  const out=scale2x(p,3,3);expect(out.length).toBe(36);
  expect([...out].filter(x=>x===0xff112233)).toHaveLength(4);
  expect(new Set(out)).toEqual(new Set(p));
});
it('카드 한자 칸 24개를 명조 글꼴로 그릴 글자로 매핑한다(6번 주황 아이콘 제외)',()=>{
  expect(CARD_KANJI.join('')).toBe('火亀神界魔惑悟超造北術怒無闘龍気助防仙力封命攻食');
  expect(cardKanjiAt(0)).toBe('火');expect(cardKanjiAt(6)).toBeNull();expect(cardKanjiAt(7)).toBe('悟');expect(cardKanjiAt(24)).toBe('食');
});
it('명조로 다시 쓸 칸의 검은 잉크는 지우고, 바탕이 투명하면 투명으로 남긴다',()=>{
  const ink=0xff000000,paper=0xffa0d8ff;
  expect([...eraseKanjiInk(new Uint32Array([0,ink,0,ink]))]).toEqual([0,0,0,0]);
  expect([...eraseKanjiInk(new Uint32Array([paper,paper,ink]))]).toEqual([paper,paper,paper]);
});
it('볼은 바깥 테두리를, 옆 숫자는 외곽선까지 볼·주황 선·유파 칸을 건드리지 않는다',()=>{
  // 방어 칸은 공격 칸을 180도 돌린 자리이므로 공격 좌표로 되돌려 같은 기준으로 잰다.
  for(const attack of [true,false]){
    const {ball,side}=cardFaceLayout(attack),turn=(v:number)=>attack?v:64-v;
    const bx=turn(ball.x),by=turn(ball.y),sx=turn(side.x),sy=turn(side.y),halfW=side.w/2+SIDE_LINE,halfH=side.h/2+SIDE_LINE;
    expect(bx-ball.r).toBeGreaterThanOrEqual(8);expect(by-ball.r).toBeGreaterThanOrEqual(8);
    expect(sx-halfW-(bx+ball.r)).toBeGreaterThanOrEqual(1.9);expect(sx+halfW).toBeLessThanOrEqual(64);
    expect(sy-halfH).toBeGreaterThanOrEqual(18);expect(sy+halfH).toBeLessThanOrEqual(58);
    // 숫자와 Z가 길쭉해지지 않게 상자 비율을 묶는다.
    expect(side.zh/side.w).toBeLessThanOrEqual(1.15);expect(side.h/side.w).toBeLessThanOrEqual(1.4);
  }
});
