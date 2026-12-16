import {StoredZipWriter,type ZipReader} from './archive';
import {CARD_HIGH,cardArtFromBundle} from './card-bundle';
import {validateBundle} from './bundle';
import {createGameSink,gameBlob,type GameRecord} from './storage';
import {displayConfig,FONT_PATH,FONT_LICENSE_PATH,DISPLAY_PROFILE,webPatches,type FontAssets,type TextQuality} from './display-profile';

export async function migrateDisplayBundle(record:GameRecord,quality:TextQuality,loadAssets:()=>Promise<FontAssets>,progress:(text:string)=>void,shadow=false):Promise<GameRecord>{
  progress('글자 설정 확인 중…');
  const blob=await gameBlob(record),reader=await validateBundle(blob);
  const entry=reader.entries.find(e=>e.name==='mkxp.json')!;
  if(entry.size>1048576)throw Error('게임 설정 파일이 너무 큽니다.');
  const original=JSON.parse(new TextDecoder().decode(await reader.read(entry)));
  if(!original||typeof original!=='object'||Array.isArray(original))throw Error('게임 설정 형식 오류');
  const config=displayConfig(original,quality,shadow),patches=webPatches(shadow);
  const names=new Set(reader.entries.map(e=>e.name));
  if(original.webDisplayProfile===DISPLAY_PROFILE&&original.webTextQuality===quality&&
    ['enableHires','framebufferScalingFactor','textureScalingFactor','atlasScalingFactor','fontSub','preloadScript','webTextShadow'].every(k=>JSON.stringify(original[k])===JSON.stringify(config[k as keyof typeof config]))&&
    names.has(CARD_HIGH)&&names.has(FONT_PATH)&&names.has(FONT_LICENSE_PATH)&&Object.keys(patches).every(path=>names.has(path))){
    let same=true;
    for(const [path,source]of Object.entries(patches)){const patch=reader.entries.find(e=>e.name===path)!;if(patch.size>=65536||new TextDecoder().decode(await reader.read(patch))!==source)same=false;}
    if(same)return record;
  }
  // 원본과 새 출력이 동시에 존재하므로 새 번들 전체와 글꼴·메타데이터 여유가 필요하다.
  let estimate:StorageEstimate;
  try{estimate=await navigator.storage.estimate();}catch{throw Error('저장 공간을 확인할 수 없어 글자 설정 이전을 미뤘습니다.');}
  const required=blob.size+16*1048576;
  if(!Number.isFinite(estimate.quota)||!Number.isFinite(estimate.usage)||estimate.quota!-estimate.usage!<required)
    throw Error('저장 공간이 부족하거나 확인되지 않아 글자 설정 이전을 미뤘습니다.');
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
  progress('카드 고해상도 시트 생성 중…');
  const card=await cardArtFromBundle(reader,assets.font,assets.kanji);
  const replaced=new Set([CARD_HIGH.toLowerCase(),'mkxp.json',FONT_PATH.toLowerCase(),FONT_LICENSE_PATH.toLowerCase(),...Object.keys(webPatches(false)).map(path=>path.toLowerCase()),'fonts/galmuri11.ttf','fonts/ofl-galmuri.txt']);
  let done=0;const total=reader.entries.reduce((n,e)=>n+e.size,0);
  for(const e of reader.entries){
    progress(`글자 설정 적용 ${Math.floor(done/Math.max(total,1)*100)}% · ${e.name}`);
    if(!replaced.has(e.name.toLowerCase()))await writer.add(e.name,await reader.storedBlob(e),e.crc);
    done+=e.size;
  }
  await writer.add(FONT_PATH,assets.font);await writer.add(FONT_LICENSE_PATH,assets.license);
  await writer.add(CARD_HIGH,card);
  for(const [path,source]of Object.entries(webPatches(config.webTextShadow===true)))await writer.add(path,new Blob([source]));
  await writer.add('mkxp.json',new Blob([JSON.stringify(config,null,2)]));await writer.close();
}
