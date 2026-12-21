// 합성 archive 시험은 캔버스 생성기를 분리한다. 실제 PNG는 브라우저 하네스로 검증한다.
vi.mock('./card-bundle',()=>({CARD_HIGH:'Hires/Graphics/Pictures/カード関係.png',cardArtFromArchive:async()=>new Blob(['card']),cardArtFromBundle:async()=>new Blob(['card'])}));
import { describe, it, expect, vi } from 'vitest';
import { zipSync, strToU8 } from 'fflate';
import { safePath, ZipReader, StoredZipWriter, extractRgssFile } from './archive';
import { marshalLoad, marshalDump } from './marshal';
import { controls, gamepadButtons, InputMux, TouchPulse } from './controls';
import { savePath } from './storage';
import encryptedFixture from './fixtures/encrypted-zip.json';
import { patchedScripts, webIni, buildBundle } from './bundle';
import {webPatches} from './display-profile';
import { zlibSync, unzlibSync, strFromU8 } from 'fflate';

// 실제 게임 자료 대신 단일 Scripts 항목만 가진 RGSSAD v1을 만든다.
function scriptArchive(body:Uint8Array){
  const name=strToU8('Data/Scripts.rvdata'),out=new Uint8Array(16+name.length+body.length),view=new DataView(out.buffer);
  out.set(strToU8('RGSSAD\0\x01'));let key=0xDEADCAFE,pos=8;
  const advance=()=>{key=(Math.imul(key,7)+3)>>>0;};
  view.setUint32(pos,name.length^key,true);pos+=4;advance();
  for(const value of name){out[pos++]=value^(key&255);advance();}
  view.setUint32(pos,body.length^key,true);pos+=4;advance();
  for(let i=0;i<body.length;i++){out[pos++]=body[i]^((key>>>((i%4)*8))&255);if(i%4===3)advance();}
  return out;
}

describe('파일 묶음', () => {
  it('브라우저 묶음 생성 결과가 preload 순서와 실제 캐시 Ruby 파일을 함께 보관한다',async()=>{
    const scripts=Array.from({length:174},(_,i)=>[i,strToU8('entry'+i),zlibSync(strToU8('# synthetic '+i))]);
    for(const [i,name]of [[146,'EasyConv'],[147,'Ini_File'],[150,'Hn_Rg_Bitmap'],[169,'HnDebugWindow'],[172,'Main']]as const)scripts[i][1]=strToU8(name);
    const original=new Blob([zipSync({'DragonBallZ_RPG_Ver1.072/Graphics/synthetic.bin':new Uint8Array([7,8,9])})]);
    const patch=new Blob([zipSync({'Game.ini':strToU8('[Game]\nScripts=Data/Scripts.rvdata\nTitle=synthetic\n'),'Game.rgss2a':scriptArchive(marshalDump(scripts))})]);
    const parts:Uint8Array<ArrayBuffer>[]=[];
    await buildBundle(original,patch,'',async part=>{parts.push(part.slice());},()=>{}, {font:new Blob(['synthetic font']),license:new Blob(['synthetic license'])});
    const reader=await ZipReader.open(new Blob(parts)),names=reader.entries.map(entry=>entry.name);
    const generated=JSON.parse(strFromU8(await reader.read(reader.entries.find(entry=>entry.name==='mkxp.json')!)));
    expect(generated.preloadScript).toEqual(['Web/encoding.rb','Web/legacy_numeric.rb','Web/text_shadow.rb','Web/data_cache.rb','Web/performance.rb','Web/screen_layout.rb','Web/image_text.rb','Web/message_spacing.rb','Web/kanji_text.rb','Web/text_refinements.rb','Web/card_art.rb','Web/text_bounds.rb','Web/text_copy_bounds.rb','Web/battle_number_background.rb','Web/status_badge.rb','Web/message_layout.rb','Web/battle_selection_layout.rb','Web/uniform_text.rb','Web/option_defaults.rb','Web/autosave_menu.rb','Web/title_return.rb','Web/method_split.rb']);
    for(const path of generated.preloadScript)expect(names).toContain(path);
    for(const [path,source]of Object.entries(webPatches(false)))expect(strFromU8(await reader.read(reader.entries.find(e=>e.name===path)!))).toBe(source);
    const generatedScripts=marshalLoad(await reader.read(reader.entries.find(entry=>entry.name==='Data/ScriptsWeb.rvdata')!))as (number|Uint8Array)[][];
    expect(generatedScripts).toHaveLength(175);expect(strFromU8(generatedScripts[173][1]as Uint8Array)).toBe('Main');
    expect([...await reader.read(reader.entries.find(entry=>entry.name==='Graphics/synthetic.bin')!)]).toEqual([7,8,9]);
  });

  it('경로 이탈을 거부한다', () => {
    for (const p of ['../a','/a','a/../b','C:/a','a//b','a\u0000b']) expect(() => safePath(p)).toThrow();
    expect(safePath('Audio\\BGM\\曲.ogg')).toBe('Audio/BGM/曲.ogg');
  });
  it('ZIP 조각 출력 후 CRC를 검증한다', async () => {
    const parts: Uint8Array<ArrayBuffer>[] = [];
    const writer = new StoredZipWriter(async b => { parts.push(b.slice()); });
    await writer.add('Data/한글.rvdata', new Blob([new Uint8Array([1,2,3])]));
    await writer.close();
    const reader = await ZipReader.open(new Blob(parts));
    expect(reader.entries[0].flags & 8).toBe(0);
    const local=new DataView(await new Blob(parts).slice(0,30).arrayBuffer());
    expect(local.getUint32(22,true)).toBe(3);
    expect([...await reader.read(reader.entries[0])]).toEqual([1,2,3]);
    const bad = new Uint8Array(await new Blob(parts).arrayBuffer()); bad[bad.indexOf(1, 30)] ^= 4;
    const broken = await ZipReader.open(new Blob([bad]));
    await expect(broken.read(broken.entries[0])).rejects.toThrow(/CRC/);
  });
  it('deflate ZIP 항목을 읽는다', async () => {
    const reader = await ZipReader.open(new Blob([zipSync({'Audio/BGM/a.ogg':strToU8('abc')})]));
    expect(new TextDecoder().decode(await reader.read(reader.entries[0]))).toBe('abc');
  });
  it('ZipCrypto 실제 형식과 잘못된 암호를 검증하고 조각 해제한다',async()=>{
    const b=new Uint8Array(encryptedFixture.hex.match(/../g)!.map(h=>parseInt(h,16)));
    const r=await ZipReader.open(new Blob([b]));
    expect(strFromU8(await r.read(r.entries[0],'test-pass'))).toBe('hello encrypted zip');
    await expect(r.read(r.entries[0],'wrong')).rejects.toThrow(/비밀번호/);
    const parts:Uint8Array<ArrayBuffer>[]=[];await r.readTo(r.entries[0],async chunk=>{parts.push(chunk.slice());},'test-pass');
    expect(await new Blob(parts).text()).toBe('hello encrypted zip');
  });
  it('스트리밍 deflate 출력은 원문과 CRC가 같다',async()=>{
    const data=new Uint8Array(3*1048576).map((_,i)=>(i*37)%251);
    const r=await ZipReader.open(new Blob([zipSync({'Data/test.bin':data})]));let size=0;const out:Uint8Array<ArrayBuffer>[]=[];
    await r.readTo(r.entries[0],async b=>{size+=b.length;out.push(b.slice());});expect(size).toBe(data.length);expect(new Uint8Array(await new Blob(out).arrayBuffer())).toEqual(data);
  });
  it('잘린 RGSSAD를 거부한다', async () => {
    await expect(extractRgssFile(new Blob([new Uint8Array(8)]), 'Data/Scripts.rvdata')).rejects.toThrow();
  });
  it('Scripts Marshal 정수·문자열·배열을 바이트 그대로 왕복한다', () => {
    const value = [[-200, strToU8('Main'), new Uint8Array([0,255,7])],[0x575001,strToU8('한글'),strToU8('ruby')]];
    expect(marshalLoad(marshalDump(value))).toEqual(value);
    expect(() => marshalLoad(new Uint8Array([4,8,91,8]))).toThrow();
  });
  it('174개 중 지정 DLL 스크립트만 교체하고 Main 앞 글꼴을 추가한다',()=>{
    const src=Array.from({length:174},(_,i)=>[i,strToU8('entry'+i),zlibSync(strToU8('source '+i))]);
    for(const [i,name]of [[146,'EasyConv'],[147,'Ini_File'],[150,'Hn_Rg_Bitmap'],[169,'HnDebugWindow'],[172,'Main']]as const)src[i][1]=strToU8(name);
    const out=marshalLoad(patchedScripts(marshalDump(src)))as (number|Uint8Array)[][];expect(out).toHaveLength(175);
    for(let i=0;i<174;i++)if(![146,147,150,169].includes(i))expect(out[i+(i>=172?1:0)]).toEqual(src[i]);
    expect(strFromU8(out[172][1]as Uint8Array)).toBe('Web_Font');expect(strFromU8(unzlibSync(out[146][2]as Uint8Array))).toContain('EasyConv');
    expect(()=>patchedScripts(marshalDump([]))).toThrow();
  });
  it('INI 저장 식별자와 Scripts 경로를 phase1과 같게 고정한다',()=>{
    expect(strFromU8(webIni(strToU8('[Game]\nScripts=Data/Scripts.rvdata\nTitle=original')))).toContain('Title=DBZRPG-KO-Web-v1');
    expect(strFromU8(webIni(strToU8('[Game]\nScripts=old\nTitle=old')))).toContain('Scripts=Data/ScriptsWeb.rvdata');
    expect(()=>webIni(strToU8('[Game]'))).toThrow();
  });
});
describe('조작과 저장 경로', () => {
  it('RGSS 버튼을 코어의 실제 RetroPad 대응으로 보낸다', () => {
    expect(controls.confirm).toMatchObject({retro:'a',rgss:'C'});
    expect(controls.menu).toMatchObject({retro:'y',rgss:'X'});
    expect(controls.fast).toMatchObject({retro:'x',rgss:'A'});
    expect(controls.y.retro).toBe('l3'); expect(controls.z.retro).toBe('r3');
    expect(gamepadButtons[0]).toBe('b'); expect(gamepadButtons[3]).toBe('y');
  });
  it('두 입력원이 누른 버튼은 마지막 해제까지 유지한다', () => {
    const events: string[] = []; const mux = new InputMux((b,d) => events.push(`${b}:${d}`));
    mux.set('touch:1','a',true); mux.set('pad:0','a',true); mux.set('touch:1','a',false);
    expect(events).toEqual(['a:true']); mux.clear(); expect(events).toEqual(['a:true','a:false']);
  });
  it('빠른 탭도 최소 80ms 전달하고 취소 때 즉시 해제한다',()=>{
    vi.useFakeTimers();const events:string[]=[];const p=new TouchPulse((id,b,d)=>events.push(`${id}:${b}:${d}`));
    p.down(1,'a');p.up(1);expect(events).toEqual(['1:a:true']);vi.advanceTimersByTime(80);expect(events).toEqual(['1:a:true','1:a:false']);
    p.down(2,'b');p.cancel();expect(events.at(-1)).toBe('2:b:false');vi.useRealTimers();
  });
  it('백업은 세이브와 설정만 허용한다', () => {
    expect(savePath('saves/mkxp-z/DBZRPG-KO-Web-v1/Save01.rvdata')).toBe(true);
    expect(savePath('saves/mkxp-z/DBZRPG-KO-Web-v1/WebSettings.ini')).toBe(true);
    expect(savePath('../Save01.rvdata')).toBe(false); expect(savePath('game.mkxpz')).toBe(false);
  });
});
it('앱용 ZIP이나 원본 ZIP을 잘못 고르면 알려 준다',async()=>{
  const {validateBundle}=await import('./bundle');
  await expect(validateBundle(new Blob([zipSync({'DBZ-RPG-KR/mkxp.json':new Uint8Array([1])})]))).rejects.toThrow('앱(XP Pocket)용');
  await expect(validateBundle(new Blob([zipSync({'DragonBallZ_RPG_Ver1.072/Game.ini':new Uint8Array([1])})]))).rejects.toThrow('원본 ZIP');
});
