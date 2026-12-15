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
import {displayConfig,FONT_PATH,FONT_LICENSE_PATH,SHADOW_PATH,shadowPatch,type TextQuality} from './display-profile';
import {HIRES_PATCH_PATH,hiresPatch} from './display-profile';
import {writeHiresImages} from './hires-images';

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
export async function validateBundle(blob:Blob){const r=await ZipReader.open(blob);const names=new Set(r.entries.map(e=>e.name));for(const name of ['Game.ini','Game.rgss2a','mkxp.json','Data/ScriptsWeb.rvdata'])if(!names.has(name))throw Error('웹용 묶음에 파일이 없습니다: '+name);for(const e of r.entries)if(/\.(exe|dll)$/i.test(e.name))throw Error('실행 파일이 포함된 묶음은 가져올 수 없습니다.');return r;}
export async function buildBundle(original:Blob,patch:Blob,password:string,write:(b:Uint8Array)=>Promise<void>,progress:(s:string)=>void,assets:{font:Blob;license:Blob},spool?:(reader:ZipReader,entry:import('./archive').ZipEntry,password:string)=>Promise<Blob>,quality:TextQuality='high',shadow=false){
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
  const imageSources=quality==='high'?await writeHiresImages({entries:resources.map(r=>({...r.e,name:r.name})),read:async e=>source.read(resources.find(r=>r.name===e.name)!.e)},archive,writer,progress):[];
  const extra:Record<string,Blob>={
    'Game.rgss2a':archive,'Game.ini':new Blob([webIni(iniBytes)]),'Data/ScriptsWeb.rvdata':new Blob([patched]),
    [FONT_PATH]:assets.font,[FONT_LICENSE_PATH]:assets.license,
    [SHADOW_PATH]:new Blob([shadowPatch(shadow)]),
    [HIRES_PATCH_PATH]:new Blob([hiresPatch(quality==='high')]),
    'Web/encoding.rb':new Blob([patchSource(encoding)]),'Web/legacy_numeric.rb':new Blob([patchSource(numeric)]),'mkxp.json':new Blob([JSON.stringify({...displayConfig(config,quality,shadow),webHiresSources:imageSources},null,2)])
  };
  for(const [name,b]of Object.entries(extra))await writer.add(name,b);await writer.close();progress('묶음 생성 완료');
}
export function scriptText(data:Uint8Array){return strFromU8(unzlibSync(data));}
