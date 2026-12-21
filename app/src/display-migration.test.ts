// 합성 archive 시험은 캔버스 생성기를 분리한다. 실제 PNG는 브라우저 하네스로 검증한다.
vi.mock('./card-bundle',()=>({CARD_HIGH:'Hires/Graphics/Pictures/カード関係.png',cardArtFromArchive:async()=>new Blob(['card']),cardArtFromBundle:async()=>new Blob(['card'])}));
import {beforeEach,expect,it,vi} from 'vitest';
import {StoredZipWriter,ZipReader} from './archive';
import {FONT_PATH,FONT_LICENSE_PATH,SHADOW_PATH,shadowPatch,webPatches} from './display-profile';
const disk=vi.hoisted(()=>({blob:null as Blob|null,active:'old.mkxpz',parts:[] as Uint8Array<ArrayBuffer>[],fail:false,aborted:false,commits:0}));
vi.mock('./storage',()=>({gameBlob:async()=>disk.blob,createGameSink:async()=>({write:async(b:Uint8Array)=>{if(disk.fail)throw Error('용량 부족');disk.parts.push(b.slice());},commit:async()=>{disk.commits++;disk.active='new.mkxpz';return {name:disk.active,size:0,backend:'opfs',label:'기존 게임'};},abort:async()=>{disk.aborted=true;disk.parts=[];}})}));
import {migrateDisplayBundle} from './display-migration';
const record={name:'old.mkxpz',size:100,backend:'opfs' as const,label:'기존 게임'};
const assets=vi.fn(async()=>({font:new Blob(['noto']),license:new Blob(['OFL'])}));
async function fixture(){const parts:Uint8Array<ArrayBuffer>[]=[];const writer=new StoredZipWriter(async b=>{parts.push(b.slice());});
  for(const [name,value]of Object.entries({'Game.ini':'Title=DBZRPG-KO-Web-v1','Game.rgss2a':'game bytes','Data/ScriptsWeb.rvdata':'scripts','Audio/BGM/test.ogg':'music','mkxp.json':JSON.stringify({windowTitle:'DBZRPG-KO-Web-v1',fontSub:['Arial>Galmuri11'],preloadScript:['keep.rb']}),'Fonts/Galmuri11.ttf':'old font'}))await writer.add(name,new Blob([value]));await writer.close();return new Blob(parts);}
beforeEach(async()=>{vi.stubGlobal('navigator',{storage:{estimate:async()=>({quota:1e10,usage:0})}});disk.blob=await fixture();disk.active='old.mkxpz';disk.parts=[];disk.fail=false;disk.aborted=false;disk.commits=0;assets.mockClear();});
it('기존 게임 본문과 저장 식별자를 보존하고 설정·폰트만 교체한다',async()=>{
  const before=await ZipReader.open(disk.blob!);const progress:string[]=[];
  const result=await migrateDisplayBundle(record,'high',assets,s=>progress.push(s));
  expect(result.name).toBe('new.mkxpz');const after=await ZipReader.open(new Blob(disk.parts));
  for(const name of ['Game.ini','Game.rgss2a','Data/ScriptsWeb.rvdata','Audio/BGM/test.ogg'])expect(await after.read(after.entries.find(e=>e.name===name)!)).toEqual(await before.read(before.entries.find(e=>e.name===name)!));
  const config=JSON.parse(new TextDecoder().decode(await after.read(after.entries.find(e=>e.name==='mkxp.json')!)));
  expect(config).toMatchObject({enableHires:true,framebufferScalingFactor:2,windowTitle:'DBZRPG-KO-Web-v1',preloadScript:['keep.rb',SHADOW_PATH,'Web/data_cache.rb','Web/performance.rb','Web/screen_layout.rb','Web/image_text.rb','Web/message_spacing.rb','Web/kanji_text.rb','Web/text_refinements.rb','Web/card_art.rb','Web/text_bounds.rb','Web/text_copy_bounds.rb','Web/battle_number_background.rb','Web/status_badge.rb','Web/message_layout.rb','Web/battle_selection_layout.rb','Web/uniform_text.rb','Web/option_defaults.rb','Web/autosave_menu.rb','Web/title_return.rb','Web/method_split.rb'],webTextShadow:false});
  expect(new TextDecoder().decode(await after.read(after.entries.find(e=>e.name===SHADOW_PATH)!))).toBe(shadowPatch(false));
  for(const [path,source] of Object.entries(webPatches(false)))expect(new TextDecoder().decode(await after.read(after.entries.find(e=>e.name===path)!))).toBe(source);
  expect(after.entries.map(e=>e.name)).toContain(FONT_PATH);expect(after.entries.map(e=>e.name)).toContain(FONT_LICENSE_PATH);
  expect(progress.some(s=>s.includes('%'))).toBe(true);expect(disk.commits).toBe(1);
});
it('이미 적용된 번들은 폰트 요청과 다시 쓰기를 생략한다',async()=>{
  await migrateDisplayBundle(record,'high',assets,()=>{});disk.blob=new Blob(disk.parts);disk.commits=0;assets.mockClear();
  expect(await migrateDisplayBundle(record,'high',assets,()=>{})).toBe(record);expect(disk.commits).toBe(0);expect(assets).not.toHaveBeenCalled();
});
it.each(['Web/performance.rb','Web/screen_layout.rb','Web/image_text.rb','Web/message_spacing.rb','Web/kanji_text.rb','Web/text_refinements.rb','Web/card_art.rb','Web/text_bounds.rb','Web/text_copy_bounds.rb','Web/battle_number_background.rb','Web/status_badge.rb','Web/message_layout.rb','Web/battle_selection_layout.rb','Web/uniform_text.rb','Web/option_defaults.rb','Web/autosave_menu.rb','Web/title_return.rb','Web/method_split.rb'])('같은 프로필이어도 %s 본문이 낡으면 보존하며 교체한다',async path=>{
 await migrateDisplayBundle(record,'high',assets,()=>{});
 const reader=await ZipReader.open(new Blob(disk.parts)),parts:Uint8Array<ArrayBuffer>[]=[];
 const writer=new StoredZipWriter(async b=>{parts.push(b.slice());});
 for(const entry of reader.entries)await writer.add(entry.name,entry.name===path?new Blob(['old patch']):await reader.storedBlob(entry),entry.name===path?undefined:entry.crc);
 await writer.close();disk.blob=new Blob(parts);disk.parts=[];disk.commits=0;
 await migrateDisplayBundle(record,'high',assets,()=>{});expect(disk.commits).toBe(1);
 const after=await ZipReader.open(new Blob(disk.parts));
 expect(await after.read(after.entries.find(e=>e.name==='Game.rgss2a')!)).toEqual(new TextEncoder().encode('game bytes'));
 expect(new TextDecoder().decode(await after.read(after.entries.find(e=>e.name===path)!))).toBe(webPatches(false)[path]);
});
it.each(['Hires/Graphics/Pictures/カード関係.png','Web/screen_layout.rb','Web/image_text.rb','Web/message_spacing.rb','Web/kanji_text.rb','Web/text_refinements.rb','Web/card_art.rb','Web/text_bounds.rb','Web/text_copy_bounds.rb','Web/battle_number_background.rb','Web/status_badge.rb','Web/message_layout.rb','Web/battle_selection_layout.rb','Web/uniform_text.rb','Web/option_defaults.rb','Web/autosave_menu.rb','Web/title_return.rb','Web/method_split.rb'])('같은 프로필에서 %s가 누락되면 한 번만 복원한다',async path=>{
 await migrateDisplayBundle(record,'high',assets,()=>{});
 const source=await ZipReader.open(new Blob(disk.parts)),parts:Uint8Array<ArrayBuffer>[]=[];
 const writer=new StoredZipWriter(async b=>{parts.push(b.slice());});
 for(const entry of source.entries)if(entry.name!==path)await writer.add(entry.name,await source.storedBlob(entry),entry.crc);
 await writer.close();disk.blob=new Blob(parts);disk.parts=[];disk.commits=0;
 await migrateDisplayBundle(record,'high',assets,()=>{});
 const after=await ZipReader.open(new Blob(disk.parts));
 expect(disk.commits).toBe(1);expect(after.entries.filter(e=>e.name===path)).toHaveLength(1);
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
it('공간이 부족하면 새 파일과 폰트를 만들지 않고 이전을 중단한다',async()=>{
  vi.stubGlobal('navigator',{storage:{estimate:vi.fn(async()=>({quota:1024,usage:1023}))}});
  await expect(migrateDisplayBundle(record,'high',assets,()=>{})).rejects.toThrow('저장 공간');
  expect(assets).not.toHaveBeenCalled();expect(disk.commits).toBe(0);expect(disk.parts).toHaveLength(0);
});
it('용량 확인이 실패하면 기존 번들을 보존하고 이전하지 않는다',async()=>{
  vi.stubGlobal('navigator',{storage:{estimate:vi.fn(async()=>{throw Error('차단');})}});
  await expect(migrateDisplayBundle(record,'high',assets,()=>{})).rejects.toThrow('저장 공간');
  expect(assets).not.toHaveBeenCalled();expect(disk.commits).toBe(0);
});
it('이미 적용된 번들은 용량 조회가 막혀도 그대로 실행한다',async()=>{
  await migrateDisplayBundle(record,'high',assets,()=>{});disk.blob=new Blob(disk.parts);disk.parts=[];assets.mockClear();
  vi.stubGlobal('navigator',{storage:{estimate:async()=>{throw Error('차단');}}});
  expect(await migrateDisplayBundle(record,'high',assets,()=>{})).toBe(record);expect(assets).not.toHaveBeenCalled();expect(disk.parts).toHaveLength(0);
});
it('용량이나 사용량이 제공되지 않으면 이전을 보류한다',async()=>{
  for(const estimate of [{},{quota:1e10},{quota:NaN,usage:0}]){
    vi.stubGlobal('navigator',{storage:{estimate:async()=>estimate}});
    await expect(migrateDisplayBundle(record,'high',assets,()=>{})).rejects.toThrow('저장 공간');
  }
  expect(assets).not.toHaveBeenCalled();expect(disk.parts).toHaveLength(0);
});
