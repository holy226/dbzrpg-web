export const CARD_PATH='Graphics/Pictures/カード関係.png';
export const CARD_HIGH='Hires/'+CARD_PATH;
export function originalZGlyph(p:Uint32Array,w:number):Uint32Array{
  // 아래 숫자 행의 Z는 위 볼 안 Z와 같은 도트이며 원형 테두리가 없다.
  const glyph=new Uint32Array(256);
  for(let y=0;y<16;y++)for(let x=0;x<16;x++)glyph[y*16+x]=p[(40+y)*w+232+x];
  return glyph;
}
export const CARD_FRAMES=[[0,96],[448,96],[512,96],[640,96],[768,96],[512,272],[640,272],[768,272]];
export function restoreCardFrames(p:Uint32Array,w:number):Uint32Array{
  const out=p.slice();
  // 첫 프레임의 검은 볼 외곽선 안쪽만 마스크로 삼는다. 반대 모서리에는 볼이 없다.
  // 좌우 대응 배경을 복사하면 보라 바탕과 원래 장식선이 함께 복원된다.
  for(const [left,top]of [[4,4],[32,64]])for(let y=top;y<top+28;y++){
    const edges=[];
    for(let x=left;x<left+28;x++)if(p[(96+y)*w+x]===0xff000000)edges.push(x);
    if(edges.length<2)continue;
    for(const [fx,fy]of CARD_FRAMES)for(let x=edges[0];x<=edges.at(-1)!;x++)out[(fy+y)*w+fx+x]=p[(fy+y)*w+fx+63-x];
  }
  return out;
}
export function cardValue(index:number):string{
  if(!Number.isInteger(index)||index<0||index>7)throw Error('카드 값 범위 오류');
  return index===7?'Z':String(index+1);
}
export function cardRegions(skin:number,attack:boolean){
  let x=0,y=attack?0:32,w=32,h=32;
  if(skin===3&&attack)y=272;
  if(skin===4&&attack)y=304;
  if(skin===5)y=attack?336:368;
  if(skin===6){x=254;y=attack?400:420;w=24;h=20;}
  if(skin>=7){x=skin===7?446:670;y=attack?400:424;w=28;h=24;}
  return Array.from({length:8},(_,i)=>({x:x+w*i,y,w,h,value:cardValue(i)}));
}
export function scale2x(p:Uint32Array,w:number,h:number):Uint32Array{
  const out=new Uint32Array(w*h*4),at=(x:number,y:number)=>p[Math.max(0,Math.min(h-1,y))*w+Math.max(0,Math.min(w-1,x))];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const b=at(x,y-1),d=at(x-1,y),e=at(x,y),f=at(x+1,y),hh=at(x,y+1),n=y*2*w*2+x*2;
    out[n]=d===b&&d!==hh&&b!==f?d:e;out[n+1]=b===f&&b!==d&&f!==hh?f:e;
    out[n+w*2]=d===hh&&d!==b&&hh!==f?d:e;out[n+w*2+1]=hh===f&&d!==hh&&b!==f?f:e;
  }return out;
}
const stars=[[[0,0]],[[0,-9],[0,9]],[[0,-10],[-10,7],[10,7]],[[-9,-9],[9,-9],[-9,9],[9,9]],[[0,-13],[-13,0],[0,0],[13,0],[0,13]],[[0,-14],[-13,-4],[13,-4],[0,0],[-8,11],[8,11]],[[0,-14],[-12,-7],[12,-7],[0,0],[-12,7],[12,7],[0,14]]];
// 원작 시트는 사용자의 번들에서만 읽는다. 생성 PNG도 사용자 번들에만 저장한다.
export async function renderCardSheet(source:Blob,font:Blob):Promise<Blob>{
  const face=new FontFace('WebCard',await font.arrayBuffer());await face.load();
  const fonts=(globalThis as unknown as {fonts?:FontFaceSet;document?:Document}).fonts??globalThis.document?.fonts;
  fonts?.add(face);
  const image=await createImageBitmap(source),canvas=new OffscreenCanvas(image.width*2,image.height*2),c=canvas.getContext('2d')!;
  c.imageSmoothingEnabled=false;c.drawImage(image,0,0,canvas.width,canvas.height);
  const base=new OffscreenCanvas(image.width,image.height),b=base.getContext('2d')!;
  b.drawImage(image,0,0);const raw=b.getImageData(0,0,image.width,image.height);
  const zPixels=scale2x(originalZGlyph(new Uint32Array(raw.data.buffer),image.width),16,16);
  const zImages=new Map<number,OffscreenCanvas>();
  for(const size of [28,13]){
    // 브라우저별 소수 배율 샘플 경계 차이를 피하고 원판 팔레트만 쓰는 정수 최근접 축소다.
    const pixels=new Uint32Array(size*size);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++)pixels[y*size+x]=zPixels[Math.floor((2*y+1)*32/(2*size))*32+Math.floor((2*x+1)*32/(2*size))];
    const bitmap=new OffscreenCanvas(size,size);
    bitmap.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer),size,size),0,0);
    zImages.set(size,bitmap);
  }
  const restored=restoreCardFrames(new Uint32Array(raw.data.buffer),image.width);
  b.putImageData(new ImageData(new Uint8ClampedArray(restored.buffer as ArrayBuffer),image.width,image.height),0,0);
  c.clearRect(0,0,canvas.width,canvas.height);c.drawImage(base,0,0,canvas.width,canvas.height);
  // 유파의 원본 팔레트와 두께를 유지하는 정수 Scale2x. 얼굴·프레임은 최근접 그대로다.
  const small=new OffscreenCanvas(32,32),s=small.getContext('2d')!;
  for(let i=0;i<25;i++){
    if(i===6)continue;s.clearRect(0,0,32,32);s.drawImage(image,i*32,64,32,32,0,0,32,32);
    const pixels=s.getImageData(0,0,32,32),scaled=scale2x(new Uint32Array(pixels.data.buffer),32,32);
    c.putImageData(new ImageData(new Uint8ClampedArray(scaled.buffer as ArrayBuffer),64,64),i*64,128);
  }
  const disc=(x:number,y:number,r:number,fill:string|CanvasGradient)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();};
  const gradient=(y:number,h:number,a:string,b:string)=>{const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g;};
  const text=(label:string,x:number,y:number,w:number,h:number,a:string,b:string,outline=false)=>{
    c.save();c.font='bold 40px WebCard';c.textAlign='center';c.textBaseline='alphabetic';
    const m=c.measureText(label),tw=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,th=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
    const scale=Math.min(w/tw,h/th);c.translate(x,y);c.scale(scale,scale);
    const tx=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,ty=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
    // 채움에 덮이는 안쪽 절반을 제외한 바깥쪽 두께가 hires 1.8px가 되게 한다.
    if(outline){const t=c.getTransform();c.lineWidth=3.6/Math.max(Math.hypot(t.a,t.b),Math.hypot(t.c,t.d));c.lineJoin='round';c.strokeStyle='#172033';c.strokeText(label,tx,ty);}
    c.fillStyle=gradient(-th/2,th,a,b);c.fillText(label,tx,ty);c.restore();
  };
  // 색 보간 없이 원판 검정·보라 팔레트와 Scale2x 외형을 유지한다.
  const logo=(x:number,y:number,size:number)=>c.drawImage(zImages.get(size)!,Math.round(x-size/2),Math.round(y-size/2));
  const visited=new Set<string>();
  for(let skin=1;skin<=8;skin++)for(const attack of [true,false])for(const [i,r]of cardRegions(skin,attack).entries()){
    const key=`${r.x},${r.y}`;if(visited.has(key))continue;visited.add(key);
    c.save();c.translate(r.x*2,r.y*2);c.scale(r.w*2/64,r.h*2/64);
    c.beginPath();c.rect(0,0,64,64);c.clip();c.clearRect(0,0,64,64);
    // 작은 원과 숫자를 한 칸 안에 두어 옆 카드·가운데 유파를 침범하지 않는다.
    const cx=attack?23:41,cy=31,rad=21;
    disc(cx,cy+1,rad+2,'#10243b');disc(cx,cy,rad+1,attack?'#e0ae25':'#805126');
    disc(cx,cy,rad,gradient(cy-rad,rad*2,'#fff17e','#ff791e'));
    c.strokeStyle=attack?'#b74516':'#794119';c.lineWidth=1.5;c.beginPath();c.arc(cx,cy,rad-2,0,Math.PI*2);c.stroke();
    if(attack){
      c.strokeStyle='#fff5cd';c.lineWidth=1.8;c.beginPath();c.arc(cx,cy,rad-4,Math.PI*1.12,Math.PI*1.48);c.stroke();
      if(i===7)logo(cx,cy,28);
      else for(const [dx,dy]of stars[i]){
        const radius=(i===0?14:i<3?8:i===3?7.5:6)*.74;
        c.beginPath();for(let p=0;p<10;p++){const angle=(p*36-90)*Math.PI/180,rr=radius*(p%2?.48:1),x=cx+dx*.74+Math.cos(angle)*rr,y=cy+dy*.74+Math.sin(angle)*rr;p?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.fillStyle='#a91913';c.fill();
      }
    }else{
      c.strokeStyle='#fff5cd';c.lineWidth=1.8;c.beginPath();c.arc(cx,cy,rad-4,Math.PI*1.12,Math.PI*1.48);c.stroke();
      if(i===7)logo(cx,cy,28);
      else text('一二三四五六七'[i],cx,cy,26,25,'#000000','#000000');
    }
    if(i===7)logo(attack?55:9,34,13);
    else text(r.value,attack?55:9,34,13,21,'#fff5cd','#e0ae25',true);
    c.restore();
  }
  image.close();fonts?.delete(face);return canvas.convertToBlob({type:'image/png'});
}
