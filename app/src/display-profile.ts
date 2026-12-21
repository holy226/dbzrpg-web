import titleReturnSource from '../../patches/title_return.rb?raw';
import methodSplitSource from '../../patches/method_split.rb?raw';
import {ZipReader} from './archive';
import performanceSource from '../../patches/performance.rb?raw';
import dataCacheSource from '../../patches/data_cache.rb?raw';
import layoutSource from '../../patches/screen_layout.rb?raw';
import imageTextSource from '../../patches/image_text.rb?raw';
import shadowSource from '../../patches/text_shadow.rb?raw';
import messageSpacingSource from '../../patches/message_spacing.rb?raw';
import kanjiTextSource from '../../patches/kanji_text.rb?raw';
import textRefinementsSource from '../../patches/text_refinements.rb?raw';
import cardArtSource from '../../patches/card_art.rb?raw';
import statusBadgeSource from '../../patches/status_badge.rb?raw';
import textCopyBoundsSource from '../../patches/text_copy_bounds.rb?raw';
import textBoundsSource from '../../patches/text_bounds.rb?raw';
import battleNumberBackgroundSource from '../../patches/battle_number_background.rb?raw';
import uniformTextSource from '../../patches/uniform_text.rb?raw';
import optionDefaultsSource from '../../patches/option_defaults.rb?raw';
import autosaveMenuSource from '../../patches/autosave_menu.rb?raw';
import messageLayoutSource from '../../patches/message_layout.rb?raw';
import battleSelectionLayoutSource from '../../patches/battle_selection_layout.rb?raw';
export type TextQuality='high'|'basic';
export const TEXT_QUALITY_KEY='text-quality';
export const TEXT_SHADOW_KEY='text-shadow';
export const SHADOW_PATH='Web/text_shadow.rb';
export const FONT_PATH='Fonts/NotoSansKR-Regular.ttf';
export const FONT_LICENSE_PATH='Fonts/OFL-NotoSansKR.txt';
export const DISPLAY_PROFILE='noto-h2-v3';
export const FONT_FAMILY='Noto Sans KR';
export const fontAliases=['UmePlus Gothic','Ume Gothic','Arial','ＭＳ ゴシック','MS Gothic','VL Gothic','Verdana','PixelMplus12','美咲ゴシック','Galmuri11 Regular','Galmuri11','Noto Sans KR Regular'];
export function normalizeTextQuality(value:unknown):TextQuality{return value==='basic'?'basic':'high';}
export function normalizeTextShadow(value:unknown):boolean{return value===true;}
export function shadowPatch(enabled:boolean):string{return shadowSource.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').replace('ENABLED = false','ENABLED = '+String(enabled));}
export function webPatches(shadow:boolean):Record<string,string>{
  // 화면 패치는 성능 래퍼를 이어 호출한다. 이미지 글자는 창 대신 Cache를 보정한다.
  return {[SHADOW_PATH]:shadowPatch(shadow),
    'Web/data_cache.rb':dataCacheSource.replace(/\r\n/g,'\n'),
    'Web/performance.rb':performanceSource.replace(/\r\n/g,'\n'),
    'Web/screen_layout.rb':layoutSource.replace(/\r\n/g,'\n'),
    'Web/image_text.rb':imageTextSource.replace(/\r\n/g,'\n'),
    'Web/message_spacing.rb':messageSpacingSource.replace(/\r\n/g,'\n'),
    'Web/kanji_text.rb':kanjiTextSource.replace(/\r\n/g,'\n'),
    'Web/text_refinements.rb':textRefinementsSource.replace(/\r\n/g,'\n'),
    'Web/card_art.rb':cardArtSource.replace(/\r\n/g,'\n'),
    'Web/text_bounds.rb':textBoundsSource.replace(/\r\n/g,'\n'),
    'Web/text_copy_bounds.rb':textCopyBoundsSource.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n'),
    'Web/battle_number_background.rb':battleNumberBackgroundSource.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n'),
    'Web/status_badge.rb':statusBadgeSource.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n'),
    'Web/message_layout.rb':messageLayoutSource.replace(/\r\n/g,'\n'),
    'Web/battle_selection_layout.rb':battleSelectionLayoutSource.replace(/\r\n/g,'\n'),
    'Web/uniform_text.rb':uniformTextSource.replace(/\r\n/g,'\n'),
    'Web/option_defaults.rb':optionDefaultsSource.replace(/\r\n/g,'\n'),
    'Web/autosave_menu.rb':autosaveMenuSource.replace(/\r\n/g,'\n'),
    'Web/title_return.rb':titleReturnSource.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n'),
    // 반드시 마지막: 다른 패치가 원문을 다 고친 뒤 거대 메서드를 나눈다.
    'Web/method_split.rb':methodSplitSource.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n')};
}
export function renderSize(quality:TextQuality){return quality==='high'?{width:1280,height:960}:{width:640,height:480};}
export async function readBundleTextQuality(blob:Blob):Promise<TextQuality>{
  const reader=await ZipReader.open(blob),entry=reader.entries.find(e=>e.name==='mkxp.json');
  if(!entry||entry.size>1048576)throw Error('게임 글자 설정을 읽을 수 없습니다. 다시 열어 주세요.');
  const config=JSON.parse(new TextDecoder().decode(await reader.read(entry)));
  if(config.enableHires===true){
    if(config.framebufferScalingFactor!==2)throw Error('게임 글자 설정이 바뀌었습니다. 다시 열어 주세요.');
    return 'high';
  }
  return 'basic';
}
export function displayConfig(original:Record<string,unknown>,quality:TextQuality,shadow=false){
  // 코어의 별칭은 한 번만 치환되므로 모든 이름을 실제 family에 직접 연결한다.
  const existing=Array.isArray(original.fontSub)?original.fontSub.filter((s):s is string=>typeof s==='string').map(s=>s.split('>')[0]):[];
  const scale=quality==='high'?2:1;
  const preloads=Array.isArray(original.preloadScript)?original.preloadScript.filter((s):s is string=>typeof s==='string'):typeof original.preloadScript==='string'?[original.preloadScript]:[];
  return {...original,enableHires:quality==='high',framebufferScalingFactor:scale,textureScalingFactor:scale,atlasScalingFactor:scale,
    fontSub:[...new Set([...existing,...fontAliases])].filter(n=>n&&n!==FONT_FAMILY).map(n=>n+'>'+FONT_FAMILY),
    preloadScript:[...preloads.filter(s=>!Object.hasOwn(webPatches(shadow),s)),...Object.keys(webPatches(shadow))],
    webDisplayProfile:DISPLAY_PROFILE,webTextQuality:quality,webTextShadow:shadow};
}
// kanji: 카드 한자 24자만 남긴 Noto Serif JP Bold(생성 시트에만 쓰고 번들에는 넣지 않는다).
export interface FontAssets {font:Blob;license:Blob;kanji?:Blob;kanjiLicense?:Blob}
export async function fetchFontAssets(base:string):Promise<FontAssets>{
  const read=async(path:string)=>{const response=await fetch(base+path);if(!response.ok)throw Error('글꼴 파일 읽기 실패: '+path);return response.blob();};
  const [font,license,kanji,kanjiLicense]=await Promise.all([read('fonts/NotoSansKR-Regular.ttf'),read('licenses/OFL-NotoSansKR.txt'),read('fonts/NotoSerifJP-Bold-cards.otf'),read('licenses/OFL-NotoSerifJP.txt')]);
  return {font,license,kanji,kanjiLicense};
}
