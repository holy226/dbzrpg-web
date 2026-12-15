import {beforeEach,expect,it,vi} from 'vitest';
import {StoredZipWriter,ZipReader} from './archive';
import {FONT_PATH,FONT_LICENSE_PATH,SHADOW_PATH,shadowPatch,HIRES_PATCH_PATH} from './display-profile';
import {IMAGE_PROFILE} from './hires-images';
const disk=vi.hoisted(()=>({blob:null as Blob|null,active:'old.mkxpz',parts:[] as Uint8Array<ArrayBuffer>[],fail:false,aborted:false,commits:0}));
vi.mock('./storage',()=>({gameBlob:async()=>disk.blob,createGameSink:async()=>({write:async(b:Uint8Array)=>{if(disk.fail)throw Error('용량 부족');disk.parts.push(b.slice());},commit:async()=>{disk.commits++;disk.active='new.mkxpz';return {name:disk.active,size:0,backend:'opfs',label:'기존 게임'};},abort:async()=>{disk.aborted=true;disk.parts=[];}})}));
import {migrateDisplayBundle} from './display-migration';
const record={name:'old.mkxpz',size:100,backend:'opfs' as const,label:'기존 게임'};
const assets=vi.fn(async()=>({font:new Blob(['noto']),license:new Blob(['OFL'])}));
async function fixture(){const parts:Uint8Array<ArrayBuffer>[]=[];const writer=new StoredZipWriter(async b=>{parts.push(b.slice());});
  for(const [name,value]of Object.entries({'Game.ini':'Title=DBZRPG-KO-Web-v1','Game.rgss2a':'RGSSAD\0\x01','Data/ScriptsWeb.rvdata':'scripts','Audio/BGM/test.ogg':'music','mkxp.json':JSON.stringify({windowTitle:'DBZRPG-KO-Web-v1',fontSub:['Arial>Galmuri11'],preloadScript:['keep.rb']}),'Fonts/Galmuri11.ttf':'old font'}))await writer.add(name,new Blob([value]));await writer.close();return new Blob(parts);}
beforeEach(async()=>{disk.blob=await fixture();disk.active='old.mkxpz';disk.parts=[];disk.fail=false;disk.aborted=false;disk.commits=0;assets.mockClear();});
it('기존 게임 본문과 저장 식별자를 보존하고 설정·폰트만 교체한다',async()=>{
  const before=await ZipReader.open(disk.blob!);const progress:string[]=[];
  const result=await migrateDisplayBundle(record,'high',assets,s=>progress.push(s));
  expect(result.name).toBe('new.mkxpz');const after=await ZipReader.open(new Blob(disk.parts));
  for(const name of ['Game.ini','Game.rgss2a','Data/ScriptsWeb.rvdata','Audio/BGM/test.ogg'])expect(await after.read(after.entries.find(e=>e.name===name)!)).toEqual(await before.read(before.entries.find(e=>e.name===name)!));
  const config=JSON.parse(new TextDecoder().decode(await after.read(after.entries.find(e=>e.name==='mkxp.json')!)));
  expect(config).toMatchObject({enableHires:true,framebufferScalingFactor:2,windowTitle:'DBZRPG-KO-Web-v1',preloadScript:['keep.rb',SHADOW_PATH,HIRES_PATCH_PATH],webTextShadow:false,webImageProfile:IMAGE_PROFILE});
  expect(new TextDecoder().decode(await after.read(after.entries.find(e=>e.name===SHADOW_PATH)!))).toBe(shadowPatch(false));
  expect(after.entries.map(e=>e.name)).toContain(FONT_PATH);expect(after.entries.map(e=>e.name)).toContain(FONT_LICENSE_PATH);
  expect(progress.some(s=>s.includes('%'))).toBe(true);expect(disk.commits).toBe(1);
});
it('이미 적용된 번들은 폰트 요청과 다시 쓰기를 생략한다',async()=>{
  await migrateDisplayBundle(record,'basic',assets,()=>{});disk.blob=new Blob(disk.parts);disk.commits=0;assets.mockClear();
  expect(await migrateDisplayBundle(record,'basic',assets,()=>{})).toBe(record);expect(disk.commits).toBe(0);expect(assets).not.toHaveBeenCalled();
});
it('고화질 시트 목록이 비어 있으면 완료 프로필이어도 다시 생성한다',async()=>{
  await migrateDisplayBundle(record,'high',assets,()=>{});disk.blob=new Blob(disk.parts);disk.parts=[];disk.commits=0;
  await migrateDisplayBundle(record,'high',assets,()=>{});expect(disk.commits).toBe(1);
});
it('쓰기 실패는 이전 active를 유지하고 미완성 출력만 버린다',async()=>{
  disk.fail=true;await expect(migrateDisplayBundle(record,'high',assets,()=>{})).rejects.toThrow('용량 부족');
  expect(disk.active).toBe('old.mkxpz');expect(disk.aborted).toBe(true);expect(disk.commits).toBe(0);
});
it('보존할 게임 파일의 CRC 오류는 전환 전에 중단한다',async()=>{
  const reader=await ZipReader.open(disk.blob!);const entry=reader.entries.find(e=>e.name==='Game.rgss2a')!;
  const bytes=new Uint8Array(await disk.blob!.arrayBuffer());bytes[entry.offset+30+new TextEncoder().encode(entry.name).length]^=1;disk.blob=new Blob([bytes]);
  await expect(migrateDisplayBundle(record,'high',assets,()=>{})).rejects.toThrow('CRC');expect(disk.active).toBe('old.mkxpz');expect(disk.commits).toBe(0);expect(disk.aborted).toBe(true);
});
it('기본 모드로 바꾸면 세 배율 모두 1이 된다',async()=>{
  await migrateDisplayBundle(record,'basic',assets,()=>{});const r=await ZipReader.open(new Blob(disk.parts));const config=JSON.parse(new TextDecoder().decode(await r.read(r.entries.find(e=>e.name==='mkxp.json')!)));
  expect(config).toMatchObject({enableHires:false,framebufferScalingFactor:1,textureScalingFactor:1,atlasScalingFactor:1});
});
it('그림자 전환은 기존 프로필에도 새 정책을 쓰고 중복 파일을 만들지 않는다',async()=>{
  await migrateDisplayBundle(record,'high',assets,()=>{});disk.blob=new Blob(disk.parts);disk.parts=[];
  await migrateDisplayBundle(record,'high',assets,()=>{},true);
  const r=await ZipReader.open(new Blob(disk.parts));
  expect(r.entries.filter(e=>e.name===SHADOW_PATH)).toHaveLength(1);
  expect(new TextDecoder().decode(await r.read(r.entries.find(e=>e.name===SHADOW_PATH)!))).toBe(shadowPatch(true));
  const config=JSON.parse(new TextDecoder().decode(await r.read(r.entries.find(e=>e.name==='mkxp.json')!)));
  expect(config.webTextShadow).toBe(true);
});
