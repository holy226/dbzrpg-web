import { zlibSync, unzlibSync, strToU8, strFromU8 } from 'fflate';
import { ZipReader, StoredZipWriter, extractRgssFile, safePath } from './archive';
import { marshalLoad, marshalDump, type MarshalValue } from './marshal';
import easy from '../../patches/easy_conv.rb?raw';
import ini from '../../patches/ini_file.rb?raw';
import bitmap from '../../patches/bitmap.rb?raw';
import debug from '../../patches/debug_window.rb?raw';
import font from '../../patches/font.rb?raw';
import encoding from '../../patches/encoding.rb?raw';
import numeric from '../../patches/legacy_numeric.rb?raw';
import {displayConfig,FONT_PATH,FONT_LICENSE_PATH,webPatches,type TextQuality} from './display-profile';
import {CARD_HIGH,cardArtFromArchive} from './card-bundle';

const patchSource=(s:string)=>strToU8(s.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n'));
export function patchedScripts(data:Uint8Array){
  const scripts=marshalLoad(data) as MarshalValue[][];
  if(!Array.isArray(scripts)||scripts.length!==174||strFromU8(scripts[172][1] as Uint8Array)!=='Main')throw Error('한국어판 Ver1.072 스크립트 구성이 아닙니다.');
  const replacements:[number,string,string][]=[[146,'EasyConv',easy],[147,'Ini_File',ini],[150,'Hn_Rg_Bitmap',bitmap],[169,'HnDebugWindow',debug]];
  for(const [i,name,source]of replacements){if(strFromU8(scripts[i][1] as Uint8Array)!==name)throw Error('예상하지 못한 스크립트: '+i);scripts[i]=[scripts[i][0],strToU8('Web_'+name),zlibSync(patchSource(source))];}
  scripts.splice(172,0,[0x575001,strToU8('Web_Font'),zlibSync(patchSource(font))]);return marshalDump(scripts);
}
export function webIni(data:Uint8Array){let text=new TextDecoder('euc-kr').decode(data),scripts=false,title=false;text=text.split(/\r?\n/).map(line=>{const k=line.split('=')[0].trim().toLowerCase();if(k==='scripts'){scripts=true;return 'Scripts=Data/ScriptsWeb.rvdata';}if(k==='title'){title=true;return 'Title=DBZRPG-KO-Web-v1';}return line;}).join('\n');if(!scripts||!title)throw Error('Game.ini에 Scripts/Title이 없습니다.');return strToU8(text+'\n');}
export const config=displayConfig({preloadScript:['Web/encoding.rb','Web/legacy_numeric.rb'],rgssVersion:2,syntaxTransform:2,defScreenW:640,defScreenH:480,windowTitle:'DBZRPG-KO-Web-v1',fontKerning:false},'high');
// 비슷한 ZIP을 잘못 고르면 무엇을 골라야 하는지 알려 준다.
function wrongZip(names:Set<string>){
  if(names.has('mkxp.json'))return;
  const list=[...names];
  if(list.some(n=>/^[^/]+\/mkxp\.json$/.test(n)))throw Error('앱(XP Pocket)용 ZIP입니다. 웹판에는 DBZ-RPG-WEB.zip을 골라 주세요.');
  if(list.some(n=>/^DragonBallZ_RPG_Ver1\.072\//.test(n)))throw Error('원본 ZIP입니다. DBZ-RPG-WEB.zip을 고르거나 아래 「원본과 패치 ZIP 두 개로 넣기」를 쓰세요.');
}
export async function validateBundle(blob:Blob){const r=await ZipReader.open(blob);const names=new Set(r.entries.map(e=>e.name));wrongZip(names);for(const name of ['Game.ini','Game.rgss2a','mkxp.json','Data/ScriptsWeb.rvdata'])if(!names.has(name))throw Error('웹용 묶음에 파일이 없습니다: '+name);for(const e of r.entries)if(/\.(exe|dll)$/i.test(e.name))throw Error('실행 파일이 포함된 묶음은 가져올 수 없습니다.');return r;}
export async function buildBundle(original:Blob,patch:Blob,password:string,write:(b:Uint8Array)=>Promise<void>,progress:(s:string)=>void,assets:{font:Blob;license:Blob;kanji?:Blob},spool?:(reader:ZipReader,entry:import('./archive').ZipEntry,password:string)=>Promise<Blob>,quality:TextQuality='high',shadow=false){
  const source=await ZipReader.open(original),ko=await ZipReader.open(patch);
  const find=(name:string)=>{const matches=ko.entries.filter(e=>e.name===name||e.name.endsWith('/'+name));if(matches.length!==1)throw Error('패치 ZIP에서 파일을 하나만 찾을 수 있어야 합니다: '+name);return matches[0];};
  progress('한국어 패치 확인 중');
  const iniBytes=await ko.read(find('Game.ini'),password);
  const archive=spool?await spool(ko,find('Game.rgss2a'),password):new Blob([await ko.read(find('Game.rgss2a'),password) as Uint8Array<ArrayBuffer>]);password='';
  const patched=patchedScripts(await extractRgssFile(archive,'Data/Scripts.rvdata'));
  const writer=new StoredZipWriter(write);let count=0;
  // phase1과 동일하게 원본 외부 리소스만 사용하고 한국어 archive/INI를 덮는다.
  const resources=source.entries.map(e=>({e,name:e.name.replace(/^DragonBallZ_RPG_Ver1\.072\//,'')})).filter(({name})=>/^(Audio|Graphics|Fonts|Data)\//.test(name)&&!(/\.(exe|dll|ini|rb)$/i.test(name))&&name.toLowerCase()!=='data/scriptsweb.rvdata');
  for(const {e,name}of resources){safePath(name);progress(`리소스 변환 ${++count}/${resources.length} · ${name}`);const b=await source.read(e);await writer.add(name,new Blob([b as Uint8Array<ArrayBuffer>]));}
  const extra:Record<string,Blob>={
    [CARD_HIGH]:await cardArtFromArchive(archive,assets.font,assets.kanji),
    'Game.rgss2a':archive,'Game.ini':new Blob([webIni(iniBytes)]),'Data/ScriptsWeb.rvdata':new Blob([patched]),
    [FONT_PATH]:assets.font,[FONT_LICENSE_PATH]:assets.license,
    ...Object.fromEntries(Object.entries(webPatches(shadow)).map(([path,source])=>[path,new Blob([source])])),
    'Web/encoding.rb':new Blob([patchSource(encoding)]),'Web/legacy_numeric.rb':new Blob([patchSource(numeric)]),'mkxp.json':new Blob([JSON.stringify(displayConfig(config,quality,shadow),null,2)])
  };
  for(const [name,b]of Object.entries(extra))await writer.add(name,b);await writer.close();progress('묶음 생성 완료');
}
export function scriptText(data:Uint8Array){return strFromU8(unzlibSync(data));}
