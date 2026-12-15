import {extractRgssFile,type ZipReader,type StoredZipWriter} from './archive';
export const IMAGE_PROFILE='scale2x-cards-v1';
export const HIRES_SOURCES=['カード関係','顔カード','ZD_顔カード','カードミニゲーム素材1'].map(n=>'Graphics/Pictures/'+n+'.png');
export const isHiresSource=(name:string)=>HIRES_SOURCES.includes(name);

// 모든 RGBA 성분을 비교한다. 투명 경계의 색도 다른 픽셀로 취급한다.
export function scale2xRgba(input:Uint8ClampedArray,width:number,height:number){
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||input.length!==width*height*4)throw Error('그림 크기 오류');
  const output=new Uint8ClampedArray(width*height*16);
  const equal=(a:number,b:number)=>input[a]===input[b]&&input[a+1]===input[b+1]&&input[a+2]===input[b+2]&&input[a+3]===input[b+3];
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const e=(y*width+x)*4,b=(Math.max(0,y-1)*width+x)*4,d=(y*width+Math.max(0,x-1))*4;
    const f=(y*width+Math.min(width-1,x+1))*4,g=(Math.min(height-1,y+1)*width+x)*4;
    const smooth=!equal(b,g)&&!equal(d,f);
    const values=smooth?[equal(d,b)?d:e,equal(b,f)?f:e,equal(d,g)?d:e,equal(g,f)?f:e]:[e,e,e,e];
    for(let i=0;i<4;i++){
      const dest=((y*2+(i>>1))*width*2+x*2+(i&1))*4;
      for(let c=0;c<4;c++)output[dest+c]=input[values[i]+c];
    }
  }
  return output;
}

export async function upscalePng(blob:Blob){
  const bitmap=await createImageBitmap(blob,{premultiplyAlpha:'none',colorSpaceConversion:'none'});
  try{
    const {width,height}=bitmap;
    if(width*height>16000000||width*2>32767||height*2>32767)throw Error('고해상도 그림 크기 제한 초과');
    const source=new OffscreenCanvas(width,height),ctx=source.getContext('2d',{willReadFrequently:true})!;
    ctx.drawImage(bitmap,0,0);
    const output=new OffscreenCanvas(width*2,height*2),target=output.getContext('2d')!;
    target.putImageData(new ImageData(scale2xRgba(ctx.getImageData(0,0,width,height).data,width,height),width*2,height*2),0,0);
    return await output.convertToBlob({type:'image/png'});
  }finally{bitmap.close();}
}

// 코어의 PhysFS 마운트 순서와 같이 한국어 archive가 외부 그림보다 우선한다.
// 시트 하나씩 처리해 피크 메모리를 제한한다.
export async function writeHiresImages(reader:Pick<ZipReader,'entries'|'read'>,archive:Blob|undefined,writer:StoredZipWriter,progress:(text:string)=>void){
  const generated:string[]=[];
  for(const name of HIRES_SOURCES){
    const external=reader.entries.find(e=>e.name===name);
    let bytes:Uint8Array|undefined;
    if(archive){
      try{bytes=await extractRgssFile(archive,name);}
      catch(error){if(!(error instanceof Error&&error.message.startsWith('RGSSAD에 필요한 파일 없음:')))throw error;}
    }
    if(!bytes&&external)bytes=await reader.read(external);
    if(!bytes)continue;
    progress('카드 그림 고해상도 생성 · '+name);
    await writer.add('Hires/'+name,await upscalePng(new Blob([bytes as Uint8Array<ArrayBuffer>])));
    generated.push(name);
  }
  return generated;
}
