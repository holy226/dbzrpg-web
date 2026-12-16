import {expect,it} from 'vitest';
import {cardRegions,scale2x,cardValue,restoreCardFrames,originalZGlyph} from './card-art';
it('원판 Z는 볼 테두리를 제외한 검정·보라 도트만 추출하고 Scale2x로 보존한다',()=>{
  const w=1600,p=new Uint32Array(w*64);
  p[40*w+232]=0xff000000;p[40*w+233]=0xfff30083;
  p[34*w+226]=0xff3078ff;
  const glyph=originalZGlyph(p,w);
  expect(glyph).toHaveLength(256);expect([...glyph.slice(0,3)]).toEqual([0xff000000,0xfff30083,0]);
  expect(new Set(scale2x(glyph,16,16))).toEqual(new Set([0,0xff000000,0xfff30083]));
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
