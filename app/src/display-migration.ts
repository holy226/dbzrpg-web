import {StoredZipWriter,type ZipReader} from './archive';
import {validateBundle} from './bundle';
import {createGameSink,gameBlob,type GameRecord} from './storage';
import {displayConfig,FONT_PATH,FONT_LICENSE_PATH,DISPLAY_PROFILE,SHADOW_PATH,shadowPatch,type FontAssets,type TextQuality} from './display-profile';
import {HIRES_PATCH_PATH,hiresPatch} from './display-profile';
import {IMAGE_PROFILE,HIRES_SOURCES,writeHiresImages} from './hires-images';

export async function migrateDisplayBundle(record:GameRecord,quality:TextQuality,loadAssets:()=>Promise<FontAssets>,progress:(text:string)=>void,shadow=false):Promise<GameRecord>{
  progress('글자 설정 확인 중…');
  const reader=await validateBundle(await gameBlob(record));
  const entry=reader.entries.find(e=>e.name==='mkxp.json')!;
  if(entry.size>1048576)throw Error('게임 설정 파일이 너무 큽니다.');
  const original=JSON.parse(new TextDecoder().decode(await reader.read(entry)));
  if(!original||typeof original!=='object'||Array.isArray(original))throw Error('게임 설정 형식 오류');
  const config=displayConfig(original,quality,shadow);
  const names=new Set(reader.entries.map(e=>e.name));
  if(original.webDisplayProfile===DISPLAY_PROFILE&&original.webImageProfile===IMAGE_PROFILE&&original.webTextQuality===quality&&
    ['enableHires','framebufferScalingFactor','textureScalingFactor','atlasScalingFactor','fontSub','preloadScript','webTextShadow'].every(k=>JSON.stringify(original[k])===JSON.stringify(config[k as keyof typeof config]))&&
    names.has(FONT_PATH)&&names.has(FONT_LICENSE_PATH)&&names.has(SHADOW_PATH)&&names.has(HIRES_PATCH_PATH)&&
    Array.isArray(original.webHiresSources)&&
    (quality==='basic'?original.webHiresSources.length===0:HIRES_SOURCES.every(s=>(original.webHiresSources as unknown[]).includes(s)&&names.has('Hires/'+s)))){
    const patch=reader.entries.find(e=>e.name===SHADOW_PATH)!;
    const imagesPatch=reader.entries.find(e=>e.name===HIRES_PATCH_PATH)!;
    if(patch.size<65536&&imagesPatch.size<65536&&new TextDecoder().decode(await reader.read(patch))===shadowPatch(shadow)&&new TextDecoder().decode(await reader.read(imagesPatch))===hiresPatch(quality==='high'))return record;
  }
  const assets=await loadAssets();
  // 기존 파일은 마지막 active 전환까지 유지한다. 세이브 디렉터리는 열지 않는다.
  const sink=await createGameSink(record.label);
  try{
    await writeDisplayBundle(reader,config,assets,sink.write,progress);
    const result=await sink.commit();progress('글자 설정 적용 100% · 세이브 유지');return result;
  }catch(error){await sink.abort();throw error;}
}

export async function writeDisplayBundle(reader:ZipReader,config:Record<string,unknown>,assets:FontAssets,write:(bytes:Uint8Array)=>Promise<void>,progress:(text:string)=>void){
  const writer=new StoredZipWriter(write);
  const replaced=new Set(['mkxp.json',FONT_PATH.toLowerCase(),FONT_LICENSE_PATH.toLowerCase(),SHADOW_PATH.toLowerCase(),'fonts/galmuri11.ttf','fonts/ofl-galmuri.txt']);
  replaced.add(HIRES_PATCH_PATH.toLowerCase());
  for(const path of HIRES_SOURCES)replaced.add(('Hires/'+path).toLowerCase());
  let done=0;const total=reader.entries.reduce((n,e)=>n+e.size,0);
  for(const e of reader.entries){
    progress(`글자 설정 적용 ${Math.floor(done/Math.max(total,1)*100)}% · ${e.name}`);
    if(!replaced.has(e.name.toLowerCase()))await writer.add(e.name,await reader.storedBlob(e),e.crc);
    done+=e.size;
  }
  await writer.add(FONT_PATH,assets.font);await writer.add(FONT_LICENSE_PATH,assets.license);
  await writer.add(SHADOW_PATH,new Blob([shadowPatch(config.webTextShadow===true)]));
  await writer.add(HIRES_PATCH_PATH,new Blob([hiresPatch(config.enableHires===true)]));
  const archiveEntry=reader.entries.find(e=>e.name==='Game.rgss2a');
  config={...config,webHiresSources:config.enableHires===true?await writeHiresImages(reader,archiveEntry?await reader.storedBlob(archiveEntry):undefined,writer,progress):[]};
  await writer.add('mkxp.json',new Blob([JSON.stringify(config,null,2)]));await writer.close();
}
