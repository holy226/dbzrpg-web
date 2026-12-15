import {expect,it,vi} from 'vitest';
import {scale2xRgba,isHiresSource,IMAGE_PROFILE} from './hires-images';
import {extractRgssFile} from './archive';

function rgssFixture(){
  const chunks:number[]=[82,71,83,83,65,68,0,1];let key=0xdeadcafe;
  const next=()=>{key=(Math.imul(key,7)+3)>>>0;};
  const word=(v:number)=>{const n=(v^key)>>>0;for(let i=0;i<4;i++)chunks.push((n>>>(i*8))&255);next();};
  for(const [name,body] of [['Data/skip',new Uint8Array(70000)],['Graphics/Pictures/顔カード.png',new Uint8Array([1,2,3,4,5])]] as const){
    const raw=new TextEncoder().encode(name);word(raw.length);
    for(const b of raw){chunks.push(b^(key&255));next();}word(body.length);
    let bk=key;
    for(let i=0;i<body.length;i++){chunks.push(body[i]^((bk>>>((i%4)*8))&255));if(i%4===3)bk=(Math.imul(bk,7)+3)>>>0;}
  }
  return new Blob([new Uint8Array(chunks)]);
}
it('큰 RGSSAD 본문을 건너뛰어 일본어 경로의 실제 데이터를 복호화한다',async()=>{
  expect(Array.from(await extractRgssFile(rgssFixture(),'Graphics/Pictures/顔カード.png'))).toEqual([1,2,3,4,5]);
  await expect(extractRgssFile(rgssFixture().slice(0,-1),'Graphics/Pictures/顔カード.png')).rejects.toThrow('잘린 RGSSAD');
});
it('RGSSAD 헤더의 작은 읽기를 묶어 저장소 왕복을 줄인다',async()=>{
  const blob=rgssFixture(),reads=vi.spyOn(blob,'slice');
  await extractRgssFile(blob,'Graphics/Pictures/顔カード.png');
  expect(reads.mock.calls.length).toBeLessThanOrEqual(4);
});

it('모서리를 이웃 색으로 채우고 알파 및 외곽 픽셀을 보존한다',()=>{
  const data=new Uint8ClampedArray([0,0,0,0, 255,0,0,255, 0,0,0,0,
    255,0,0,255, 0,0,255,128, 0,255,0,255,
    0,0,0,0, 0,255,0,255, 0,0,0,0]);
  const out=scale2xRgba(data,3,3);
  const pixel=(x:number,y:number)=>Array.from(out.slice((y*6+x)*4,(y*6+x)*4+4));
  expect(pixel(2,2)).toEqual([255,0,0,255]);
  expect(pixel(3,2)).toEqual([0,0,255,128]);
  expect(pixel(3,3)).toEqual([0,255,0,255]);
  expect(pixel(0,0)).toEqual([0,0,0,0]);
});
it('1픽셀과 불투명도만 다른 색을 혼동하지 않는다',()=>{
  expect(Array.from(scale2xRgba(new Uint8ClampedArray([1,2,3,4]),1,1))).toEqual(Array(4).fill([1,2,3,4]).flat());
  expect(()=>scale2xRgba(new Uint8ClampedArray(3),1,1)).toThrow();
});
it('실제 사용되는 카드 시트만 선택하고 복사본·Hires는 제외한다',()=>{
  for(const name of ['カード関係','顔カード','ZD_顔カード','カードミニゲーム素材1'])expect(isHiresSource('Graphics/Pictures/'+name+'.png')).toBe(true);
  for(const name of ['Hires/Graphics/Pictures/顔カード.png','Graphics/Pictures/カード関係 - コピー.png','Graphics/Pictures/文字.png'])expect(isHiresSource(name)).toBe(false);
  expect(IMAGE_PROFILE).toBeTruthy();
});
