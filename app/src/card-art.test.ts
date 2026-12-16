import {expect,it} from 'vitest';
import {cardRegions,scale2x,cardValue,restoreCardFrames,zLogoPolygons,CARD_KANJI,cardKanjiAt,eraseKanjiInk} from './card-art';
it('Z는 원판 도트 칸 64개와 일치하는 매끈한 윤곽선 하나이고 180도 대칭이다',()=>{
  const z=zLogoPolygons(),grid=['.#######','########','##..###.','#.####..','..####.#','.###..##','########','#######.'];
  expect(z).toHaveLength(1);expect(z[0].color).toBe('#000000');
  const P=z[0].points,key=(x:number,y:number)=>`${x},${y}`,set=new Set(P.map(([x,y])=>key(x,y)));
  for(const [x,y]of P)expect(set.has(key(16-x,16-y))).toBe(true);
  // 계단이 아닌 사선 변이 있어야 부드럽다.
  expect(P.some(([x,y],i)=>{const [u,v]=P[(i+1)%P.length];return x!==u&&y!==v;})).toBe(true);
  const inside=(px:number,py:number)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [x1,y1]=P[i],[x2,y2]=P[j];if((y1>py)!==(y2>py)&&px<(x2-x1)*(py-y1)/(y2-y1)+x1)c=!c;}return c;};
  for(let y=0;y<8;y++)for(let x=0;x<8;x++)expect(inside(x*2+1,y*2+1)?'#':'.').toBe(grid[y][x]);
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
