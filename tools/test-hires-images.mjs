// Vite 시험 서버에서 실제 브라우저의 PNG 디코딩·시트 생성·번들 출력을 검증한다.
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
const {chromium}=createRequire(process.env.HIRES_PACKAGE??'D:/격신프리저2/rpg-web/package.json')('playwright-core');
const out='local/feedback/lane-hires-images';mkdirSync(out,{recursive:true});
const browser=await chromium.connectOverCDP(process.env.HARNESS_CDP_URL??'http://127.0.0.1:9222');
const context=await browser.newContext();
try{
  const page=await context.newPage();
  await page.route('**/hires-test.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>그림 생성 시험</title>'}));
  await page.goto(process.env.HIRES_TEST_URL??'http://127.0.0.1:8816/hires-test.html');
  const result=await page.evaluate(async()=>{
    const {upscalePng,scale2xRgba,HIRES_SOURCES,IMAGE_PROFILE}=await import('/src/hires-images.ts');
    const {StoredZipWriter,ZipReader}=await import('/src/archive.ts');
    const {writeDisplayBundle}=await import('/src/display-migration.ts');
    const {displayConfig,HIRES_PATCH_PATH}=await import('/src/display-profile.ts');
    const assert=(v,message)=>{if(!v)throw Error(message);};
    const canvas=new OffscreenCanvas(3,3),ctx=canvas.getContext('2d');
    const rgba=new Uint8ClampedArray([0,0,0,0,255,0,0,255,0,0,0,0,255,0,0,255,0,0,255,255,0,255,0,255,0,0,0,0,0,255,0,255,0,0,0,0]);
    ctx.putImageData(new ImageData(rgba,3,3),0,0);
    const png=await canvas.convertToBlob(),upscaled=await upscalePng(png),bitmap=await createImageBitmap(upscaled);
    assert(bitmap.width===6&&bitmap.height===6,'PNG 2배 크기');
    const decoded=new OffscreenCanvas(6,6),dc=decoded.getContext('2d');dc.drawImage(bitmap,0,0);bitmap.close();
    assert(String(dc.getImageData(0,0,6,6).data)===String(scale2xRgba(rgba,3,3)),'PNG 픽셀 일치');
    const parts=[],w=new StoredZipWriter(async b=>parts.push(b.slice()));
    // 같은 이름이 양쪽에 있으면 코어와 같이 한국어 archive 그림이 우선한다.
    const patchedCanvas=new OffscreenCanvas(2,2);patchedCanvas.getContext('2d').fillRect(0,0,2,2);
    const patchedPng=new Uint8Array(await (await patchedCanvas.convertToBlob()).arrayBuffer());
    function archive(entries){
      const rgss=[82,71,83,83,65,68,0,1];let key=0xdeadcafe;
      const next=()=>{key=(Math.imul(key,7)+3)>>>0;};
      const word=n=>{n=(n^key)>>>0;for(let i=0;i<4;i++)rgss.push(n>>>(i*8)&255);next();};
      for(const [name,body] of entries){
        const raw=new TextEncoder().encode(name);word(raw.length);
        for(const b of raw){rgss.push(b^(key&255));next();}word(body.length);
        let bk=key;for(let i=0;i<body.length;i++){rgss.push(body[i]^(bk>>>((i%4)*8)&255));if(i%4===3)bk=(Math.imul(bk,7)+3)>>>0;}
      }
      return new Blob([new Uint8Array(rgss)]);
    }
    await w.add('Game.rgss2a',archive([[HIRES_SOURCES[0],patchedPng]]));
    await w.add('Audio/keep.ogg',new Blob(['preserved']));
    for(const name of HIRES_SOURCES){await w.add(name,png);await w.add('Hires/'+name,new Blob(['old']));}
    await w.add('Hires/Graphics/Pictures/unrelated.png',png);await w.close();
    const reader=await ZipReader.open(new Blob(parts));
    const write=async(quality)=>{
      const output=[],progress=[];
      await writeDisplayBundle(reader,displayConfig({},quality),{font:new Blob(['font']),license:new Blob(['license'])},async b=>output.push(b.slice()),s=>progress.push(s));
      const r=await ZipReader.open(new Blob(output));
      const config=JSON.parse(new TextDecoder().decode(await r.read(r.entries.find(e=>e.name==='mkxp.json'))));
      assert(config.webImageProfile===IMAGE_PROFILE,'이미지 프로필');
      assert(config.preloadScript.includes(HIRES_PATCH_PATH),'명시적 Hires 패치');
      assert(new Set(r.entries.map(e=>e.name)).size===r.entries.length,'경로 중복 없음');
      assert(new TextDecoder().decode(await r.read(r.entries.find(e=>e.name==='Audio/keep.ogg')))==='preserved','원본 본문 보존');
      assert(r.entries.some(e=>e.name==='Hires/Graphics/Pictures/unrelated.png'),'다른 Hires 보존');
      for(const name of HIRES_SOURCES){
        const entry=r.entries.find(e=>e.name==='Hires/'+name);
        if(quality==='basic'){assert(!entry,'기본 화질에 생성하지 않음');continue;}
        const bytes=await r.read(entry),img=await createImageBitmap(new Blob([bytes]));
        const size=name===HIRES_SOURCES[0]?4:6;
        assert(img.width===size&&img.height===size,'archive 우선 및 외부 fallback 2배 PNG');img.close();
      }
      assert(config.webHiresSources.length===(quality==='high'?4:0),'생성 파일 목록');
      return {quality,entries:r.entries.length,generated:config.webHiresSources,progressCount:progress.length};
    };
    const {buildBundle}=await import('/src/bundle.ts');
    const {marshalDump}=await import('/src/marshal.ts');
    const enc=s=>new TextEncoder().encode(s);
    const scripts=Array.from({length:174},(_,i)=>[i,enc('entry'+i),new Uint8Array([0])]);
    for(const [i,name]of [[146,'EasyConv'],[147,'Ini_File'],[150,'Hn_Rg_Bitmap'],[169,'HnDebugWindow'],[172,'Main']])scripts[i][1]=enc(name);
    async function zip(entries){const chunks=[],writer=new StoredZipWriter(async b=>chunks.push(b.slice()));for(const [n,b]of entries)await writer.add(n,b);await writer.close();return new Blob(chunks);}
    const original=await zip([['DragonBallZ_RPG_Ver1.072/'+HIRES_SOURCES[0],png],['DragonBallZ_RPG_Ver1.072/Audio/test.ogg',new Blob(['audio'])],['DragonBallZ_RPG_Ver1.072/Game.exe',new Blob(['never execute'])]]);
    const patch=await zip([['Game.ini',new Blob(['[Game]\nScripts=Data/Scripts.rvdata\nTitle=original'])],['Game.rgss2a',archive([['Data/Scripts.rvdata',marshalDump(scripts)],[HIRES_SOURCES[0],patchedPng]])]]);
    const freshParts=[];
    await buildBundle(original,patch,'',async b=>freshParts.push(b.slice()),()=>{},{font:new Blob(['font']),license:new Blob(['license'])});
    const fresh=await ZipReader.open(new Blob(freshParts));
    assert(!fresh.entries.some(e=>/\.(exe|dll)$/i.test(e.name)),'실행 파일 제외');
    const freshEntry=fresh.entries.find(e=>e.name==='Hires/'+HIRES_SOURCES[0]);
    const freshImage=await createImageBitmap(new Blob([await fresh.read(freshEntry)]));
    assert(freshImage.width===4&&freshImage.height===4,'새 가져오기도 한국어 archive 우선');freshImage.close();
    return {pngPixelsMatch:true,freshImport:{archivePrecedence:true,executablesExcluded:true},high:await write('high'),basic:await write('basic')};
  });
  writeFileSync(out+'/browser-generator.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}finally{await context.close();await browser.close();}
