export const CARD_PATH='Graphics/Pictures/カード関係.png';
export const CARD_HIGH='Hires/'+CARD_PATH;
// 사용자 선택: 각진 굵은 Z(나) + 명조 Z의 꼬리(라). 16칸 좌표, 180도 대칭.
const Z_OUTLINE:[number,number][]=[[1,1],[15,1],[15,4.2],[6.6,11.8],[13.3,11.8],[13.6,10.2],[15,9.2],[15,15],
  [1,15],[1,11.8],[9.4,4.2],[2.7,4.2],[2.4,5.8],[1,6.8]];
export function zLogoPolygons():{color:string;points:[number,number][]}[]{return [{color:'#000000',points:Z_OUTLINE.map(([x,y])=>[x,y])}];}
// 시트 64행 32×32 칸의 유파 한자. 6번은 주황 아이콘이라 글자가 아니다.
export const CARD_KANJI=[...'火亀神界魔惑悟超造北術怒無闘龍気助防仙力封命攻食'];
export function cardKanjiAt(index:number):string|null{return index===6?null:CARD_KANJI[index<6?index:index-1]??null;}
// 상태 화면의 기존 괄호 영역 안에 128×68 배지를 비율에 맞춰 배치한다.
export const STATUS_BADGE={x:2,y:64,w:60,h:32,sheetW:128,sheetH:68} as const;
export function statusBadgeSlot(classId:number):number|null{
  if(!Number.isInteger(classId)||classId<1||classId>25||classId===7)return null;
  return classId<=6?classId-1:classId-2;
}
// 검은 잉크를 칸의 가장 흔한 불투명 밝은 바탕색으로, 바탕이 투명하면 투명으로 지운다(제자리 수정).
export function eraseKanjiInk(p:Uint32Array):Uint32Array{
  const counts=new Map<number,number>(),rgb=(v:number)=>(v&255)+(v>>8&255)+(v>>16&255);
  for(const v of p)if(v>>>24===255&&rgb(v)>450)counts.set(v,(counts.get(v)??0)+1);
  const paper=[...counts].sort((x,y)=>y[1]-x[1])[0]?.[0]??0;
  for(let n=0;n<p.length;n++)if(p[n]>>>24===255&&rgb(p[n])<300)p[n]=paper;
  return p;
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
// 볼과 옆 글자의 자리(64칸 좌표). 실제 게임 화면에서 잰 공격 칸 안의 카드 선은 다음과 같다.
//   바깥 테두리 x·y<8, 주황 선 x·y=12~16, 가운데 유파 칸 y>=60. 방어 칸은 이것을 180도 돌린 것이다.
// 볼은 바깥 테두리를, 글자는 외곽선까지 볼·주황 선·유파 칸을 건드리지 않아야 한다.
export const SIDE_LINE=1.8;
// 공격 볼의 별과 볼 안 Z가 함께 쓰는 색.
export const STAR_COLOR='#a91913';
export function cardFaceLayout(attack:boolean){
  const r=17,y=34,w=16.4,ball={x:8+r,y,r},side={x:64-SIDE_LINE-w/2,y,w,h:22,zh:18};
  return attack?{ball,side}:{ball:{...ball,x:64-ball.x,y:64-y},side:{...side,x:64-side.x,y:64-y}};
}
const stars=[[[0,0]],[[0,-9],[0,9]],[[0,-10],[-10,7],[10,7]],[[-9,-9],[9,-9],[-9,9],[9,9]],[[0,-13],[-13,0],[0,0],[13,0],[0,13]],[[0,-14],[-13,-4],[13,-4],[0,0],[-8,11],[8,11]],[[0,-14],[-12,-7],[12,-7],[0,0],[-12,7],[12,7],[0,14]]];
// 원작 시트는 사용자의 번들에서만 읽는다. 생성 PNG도 사용자 번들에만 저장한다.
export async function renderCardSheet(source:Blob,font:Blob,kanji?:Blob):Promise<Blob>{
  const face=new FontFace('WebCard',await font.arrayBuffer());await face.load();
  const fonts=(globalThis as unknown as {fonts?:FontFaceSet;document?:Document}).fonts??globalThis.document?.fonts;
  fonts?.add(face);
  const image=await createImageBitmap(source),sheetHeight=image.height*2,canvas=new OffscreenCanvas(image.width*2,sheetHeight);
  let c=canvas.getContext('2d')!;
  c.imageSmoothingEnabled=false;c.drawImage(image,0,0,canvas.width,sheetHeight);
  const base=new OffscreenCanvas(image.width,image.height),b=base.getContext('2d')!;
  b.drawImage(image,0,0);const raw=b.getImageData(0,0,image.width,image.height);
  const restored=restoreCardFrames(new Uint32Array(raw.data.buffer),image.width);
  b.putImageData(new ImageData(new Uint8ClampedArray(restored.buffer as ArrayBuffer),image.width,image.height),0,0);
  c.clearRect(0,0,canvas.width,canvas.height);c.drawImage(base,0,0,canvas.width,sheetHeight);
  // 유파 한자: 명조 글꼴이 있으면 원본 칸 바탕 위에 Noto Serif JP Bold로 다시 쓰고,
  // 없으면 원본 도트의 정수 Scale2x로 둔다. 얼굴·프레임은 최근접 그대로다.
  let kanjiFace:FontFace|null=null;
  if(kanji){kanjiFace=new FontFace('WebKanjiSerif',await kanji.arrayBuffer());await kanjiFace.load();fonts?.add(kanjiFace);}
  const small=new OffscreenCanvas(32,32),s=small.getContext('2d')!;
  for(let i=0;i<25;i++){
    const label=cardKanjiAt(i);if(!label)continue;
    s.clearRect(0,0,32,32);s.drawImage(image,i*32,64,32,32,0,0,32,32);
    const pixels=s.getImageData(0,0,32,32),scaled=scale2x(new Uint32Array(pixels.data.buffer),32,32);
    if(kanjiFace)eraseKanjiInk(scaled);
    c.putImageData(new ImageData(new Uint8ClampedArray(scaled.buffer as ArrayBuffer),64,64),i*64,128);
    if(kanjiFace){
      c.save();c.font='48px WebKanjiSerif';c.textAlign='center';c.textBaseline='alphabetic';c.fillStyle='#000000';
      const m=c.measureText(label),tw=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,th=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
      const k=Math.min(50/tw,50/th);c.translate(i*64+32,160);c.scale(k,k);
      c.fillText(label,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);c.restore();
      // 전투에서 맞는 유파 카드가 깜빡일 때 쓰는 240행 주황 한자도 같은 명조로 다시 쓴다.
      if(image.height>=272){
        c.clearRect(i*64,480,64,64);
        c.save();c.font='48px WebKanjiSerif';c.textAlign='center';c.textBaseline='alphabetic';c.fillStyle='#ff7830';
        c.translate(i*64+32,512);c.scale(k,k);
        c.fillText(label,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);c.restore();
      }
    }
  }
  const disc=(x:number,y:number,r:number,fill:string|CanvasGradient)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();};
  const gradient=(y:number,h:number,a:string,b:string)=>{const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g;};
  // 볼 옆 숫자와 Z의 색·외곽선. 외곽선은 채움에 덮이는 안쪽 절반을 뺀 바깥쪽이 SIDE_LINE이다.
  const SIDE={light:'#fff5cd',dark:'#e0ae25',line:'#172033'};
  const text=(label:string,x:number,y:number,w:number,h:number,a:string,b:string,outline=false)=>{
    c.save();c.font='bold 40px WebCard';c.textAlign='center';c.textBaseline='alphabetic';
    const m=c.measureText(label),tw=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,th=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
    // 글꼴의 원래 비율을 지킨다. 한쪽만 늘이면 숫자가 길쭉해 보인다.
    const scale=Math.min(w/tw,h/th);c.translate(x,y);c.scale(scale,scale);
    const tx=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,ty=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
    if(outline){const t=c.getTransform();c.lineWidth=2*SIDE_LINE/Math.max(Math.hypot(t.a,t.b),Math.hypot(t.c,t.d));c.lineJoin='round';c.strokeStyle=SIDE.line;c.strokeText(label,tx,ty);}
    c.fillStyle=gradient(-th/2,th,a,b);c.fillText(label,tx,ty);c.restore();
  };
  // 매끈한 윤곽선을 안티에일리어싱으로 채운다. 볼 안은 별색 정사각, 볼 옆(side)은 숫자와 같은 색·외곽선이다.
  const logo=(x:number,y:number,w:number,h=w,side=false)=>{
    c.beginPath();
    for(const {points}of zLogoPolygons())points.forEach(([px,py],n)=>n?c.lineTo(x+(px/16-.5)*w,y+(py/16-.5)*h):c.moveTo(x+(px/16-.5)*w,y+(py/16-.5)*h));
    c.closePath();
    if(side){const t=c.getTransform();c.lineWidth=2*SIDE_LINE/Math.max(Math.hypot(t.a,t.b),Math.hypot(t.c,t.d));c.lineJoin='round';c.strokeStyle=SIDE.line;c.stroke();}
    c.fillStyle=side?gradient(y-h/2,h,SIDE.light,SIDE.dark):STAR_COLOR;c.fill();
  };
  const visited=new Set<string>();
  for(let skin=1;skin<=8;skin++)for(const attack of [true,false])for(const [i,r]of cardRegions(skin,attack).entries()){
    const key=`${r.x},${r.y}`;if(visited.has(key))continue;visited.add(key);
    c.save();c.translate(r.x*2,r.y*2);c.scale(r.w*2/64,r.h*2/64);
    c.beginPath();c.rect(0,0,64,64);c.clip();c.clearRect(0,0,64,64);
    // 작은 원과 숫자를 한 칸 안에 두어 옆 카드·가운데 유파를 침범하지 않는다.
    // 볼은 반지름 23(그림자 테 포함) 기준으로 그리고 배치 크기에 맞춰 통째로 줄인다.
    const {ball,side}=cardFaceLayout(attack),cx=0,cy=0,rad=21;
    c.save();c.translate(ball.x,ball.y);c.scale(ball.r/23,ball.r/23);
    disc(cx,cy+1,rad+2,'#10243b');disc(cx,cy,rad+1,attack?'#e0ae25':'#805126');
    disc(cx,cy,rad,gradient(cy-rad,rad*2,'#fff17e','#ff791e'));
    c.strokeStyle=attack?'#b74516':'#794119';c.lineWidth=1.5;c.beginPath();c.arc(cx,cy,rad-2,0,Math.PI*2);c.stroke();
    if(attack){
      c.strokeStyle='#fff5cd';c.lineWidth=1.8;c.beginPath();c.arc(cx,cy,rad-4,Math.PI*1.12,Math.PI*1.48);c.stroke();
      if(i===7)logo(cx,cy,26);
      else for(const [dx,dy]of stars[i]){
        const radius=(i===0?14:i<3?8:i===3?7.5:6)*.74;
        c.beginPath();for(let p=0;p<10;p++){const angle=(p*36-90)*Math.PI/180,rr=radius*(p%2?.48:1),x=cx+dx*.74+Math.cos(angle)*rr,y=cy+dy*.74+Math.sin(angle)*rr;p?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.fillStyle=STAR_COLOR;c.fill();
      }
    }else{
      c.strokeStyle='#fff5cd';c.lineWidth=1.8;c.beginPath();c.arc(cx,cy,rad-4,Math.PI*1.12,Math.PI*1.48);c.stroke();
      if(i===7)logo(cx,cy,26);
      else text('一二三四五六七'[i],cx,cy,26,25,'#000000','#000000');
    }
    c.restore();
    // Z 윤곽은 상자의 14/16만 채우므로 그만큼 키운다. 숫자 높이를 맞추면 길쭉해지므로 높이는 따로 둔다.
    if(i===7)logo(side.x,side.y,side.w*16/14,side.zh*16/14,true);
    else text(r.value,side.x,side.y,side.w,side.h,SIDE.light,SIDE.dark,true);
    c.restore();
  }
  // 캔버스 높이만 바꿔도 브라우저의 작은 그라데이션 래스터가 달라진다.
  // 기존 크기에서 렌더한 RGBA를 그대로 복사한 뒤 별도 영역에 배지를 추가한다.
  const result=new OffscreenCanvas(canvas.width,sheetHeight+STATUS_BADGE.sheetH),pixels=c.getImageData(0,0,canvas.width,sheetHeight);
  c=result.getContext('2d')!;c.putImageData(pixels,0,0);
  // 상태 화면 유파 배지. 기존 카드 영역에는 그리지 않는다.
  for(let classId=1;classId<=25;classId++){
    const slot=statusBadgeSlot(classId);if(slot===null)continue;const label=CARD_KANJI[slot];
    c.save();c.translate(slot*STATUS_BADGE.sheetW,sheetHeight);
    // 사용자 참고 그림: 가로로 긴 상자 위에 위아래로 더 큰 한자 상자를 겹친 모양.
    const round=(x:number,y:number,w:number,h:number,r:number)=>{c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();};
    // 아래 상자: 가로로 긴 상자 하나(주황빛 분홍 띠 테두리, 속은 크림). 그 위에 한자 상자를 겹친다.
    round(3,9,122,46,10);c.fillStyle='#3a2620';c.fill();
    const ring=c.createLinearGradient(0,10,0,53);ring.addColorStop(0,'#ffa286');ring.addColorStop(1,'#f0745a');
    round(4.5,10.5,119,43,9);c.fillStyle=ring;c.fill();
    round(9,15,110,34,5);c.fillStyle='#ffc6aa';c.fill();
    round(11,17,106,30,4);c.fillStyle='#fde6c8';c.fill();
    // 위 상자: 가운데 한자 상자(전체의 약 46%, 가는 테두리)를 긴 상자 위에 겹친다.
    round(34,3,60,57,2.5);c.fillStyle='#3a2620';c.fill();
    round(35.5,4.5,57,54,1.5);c.fillStyle='#fde3bd';c.fill();
    c.font=kanjiFace?'48px WebKanjiSerif':'48px serif';c.textAlign='center';c.textBaseline='alphabetic';
    const m=c.measureText(label),tw=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,th=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent,k=Math.min(51/tw,50/th);
    c.translate(64,31.5);c.scale(k,k);c.fillStyle='#1a0e08';
    c.fillText(label,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);c.restore();
  }
  image.close();fonts?.delete(face);if(kanjiFace)fonts?.delete(kanjiFace);return result.convertToBlob({type:'image/png'});
}
