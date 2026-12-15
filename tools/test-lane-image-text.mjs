// 실제 게임을 새 CDP context에서 실행한다. 원본 자료와 캡처는 local/에만 둔다.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdirSync,writeFileSync,appendFileSync,readFileSync,rmSync} from 'node:fs';
import {createInterface} from 'node:readline';
import {installLoadingMute} from './loading-harness.mjs';
const require=createRequire(resolve('../rpg-web/package.json'));
const {chromium}=require('playwright-core');
const name=process.argv[2]??'before';
if(!/^[a-z-]+$/.test(name))throw Error('잘못된 증거 이름');
const out=resolve(process.env.IMAGE_TEXT_OUT??'local/feedback/lane-image-text',name);mkdirSync(out,{recursive:true});
rmSync(out+'/assertions.json',{force:true});
const browser=await chromium.connectOverCDP(process.env.HARNESS_CDP_URL??'http://127.0.0.1:9222');
const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,serviceWorkers:'block'});
// SW 없는 계측 context의 문서/워커에만 격리 헤더를 제공한다. 오프라인 시험은 아니다.
await context.route('**/*',async route=>{
 const request=route.request();
 if(!['document','script'].includes(request.resourceType()))return route.continue();
 const response=await route.fetch();
 const options={response,headers:{...response.headers(),'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'}};
 if((name.startsWith('baseline')||process.env.IMAGE_TEXT_PROBE==='1')&&request.resourceType()==='script'){
   const source=await response.text(),index=source.indexOf('module WebImageText');
   if(index>=0){const start=source.lastIndexOf('`',index),end=source.indexOf('`',index);if(start<0||end<0)throw Error('시험 패치 경계 변경');
     if(name.startsWith('baseline'))options.body=source.slice(0,start+1)+"puts '[test-only] Image text baseline disabled'\n"+source.slice(end);
     else {const probe=readFileSync(resolve('tools/image-text-probe.rb'),'utf8').replace(/\\/g,'\\\\').replace(/`/g,'\\`').replace(/\$\{/g,'\\${');options.body=source.slice(0,end)+'\n'+probe+source.slice(end);}
   }
 }
 if(process.env.IMAGE_TEXT_MUTANT==='1'&&options.body)options.body=options.body.replace('[0,2,3,4,5,6,7].each','(0..7).each');
 await route.fulfill(options);
});
const page=await context.newPage();const log=out+'/console.txt';writeFileSync(log,'');
await page.goto('chrome://version');
if(!(await page.locator('#command_line').textContent()).includes('--mute-audio'))throw Error('공유 Chrome 음소거 인자 없음');
await context.addInitScript(installLoadingMute);
writeFileSync(out+'/runner-log.txt','');
page.on('console',m=>appendFileSync(log,m.text()+'\n'));page.on('pageerror',e=>appendFileSync(log,'PAGEERROR '+e.stack+'\n'));
const shots={};
async function shot(scene){shots[scene]=await page.evaluate(()=>{const c=document.querySelector('canvas');return {dpr:devicePixelRatio,canvas:c?{width:c.width,height:c.height,rect:c.getBoundingClientRect().toJSON()}:null};});await page.screenshot({path:out+'/'+scene+'.png'});appendFileSync(out+'/runner-log.txt','\n'+await page.evaluate(()=>localStorage.getItem('dbz-diag')??''));writeFileSync(out+'/verification.json',JSON.stringify({viewport:{width:390,height:844},dpr:3,shots},null,2));}
try{
 await page.goto(process.env.IMAGE_TEXT_URL??'http://127.0.0.1:8811/dbzrpg/');
 await page.waitForTimeout(1000);await page.reload();
 if(name.includes('basic'))await page.locator('#text-quality').selectOption('basic',{force:true});
 await page.locator('summary').filter({hasText:'PC에서 만든'}).click();
 const cdp=await context.newCDPSession(page);
 const {root}=await cdp.send('DOM.getDocument');
 const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'#bundle'});
 await cdp.send('DOM.setFileInputFiles',{nodeId,files:[process.env.IMAGE_TEXT_BUNDLE??resolve('../rpg-web/local/runner/aeth/aetherion.mkxpz')]});
 await page.locator('#start').waitFor({state:'visible',timeout:300000});
 await page.screenshot({path:out+'/migrated.png'});
 const migration=await page.evaluate(async()=>{
   const root=await navigator.storage.getDirectory(),configs=[];
   for await(const [name,handle] of root.entries())if(handle.kind==='file'&&name.endsWith('.mkxpz')){
     const file=await handle.getFile(),tail=new Uint8Array(await file.slice(Math.max(0,file.size-1048576)).arrayBuffer()),view=new DataView(tail.buffer);
     for(let i=0;i+46<tail.length;i++)if(view.getUint32(i,true)===0x02014b50){
       const length=view.getUint16(i+28,true),path=new TextDecoder().decode(tail.subarray(i+46,i+46+length));
       if(path!=='mkxp.json')continue;
       const offset=view.getUint32(i+42,true),size=view.getUint32(i+24,true),header=new DataView(await file.slice(offset,offset+30).arrayBuffer());
       const start=offset+30+header.getUint16(26,true)+header.getUint16(28,true);
       configs.push({name,size:file.size,config:JSON.parse(await file.slice(start,start+size).text())});
     }
   }
   return configs;
 });
 writeFileSync(out+'/migration.json',JSON.stringify(migration,null,2));
 // 기존 시험 세이브의 복사본만 새 context에 넣는다. 원본 파일은 읽기 전용이다.
 if(process.env.IMAGE_TEXT_SEED==='1')await page.evaluate(async files=>{
   const root=await navigator.storage.getDirectory();
   for(const [path,encoded] of Object.entries(files)){
     const parts=path.split('/');let dir=root;
     for(const name of parts.slice(0,-1))dir=await dir.getDirectoryHandle(name,{create:true});
     const writable=await(await dir.getFileHandle(parts.at(-1),{create:true})).createWritable();
     await writable.write(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)));await writable.close();
   }
 },Object.fromEntries(Object.entries(createRequire(resolve('app/package.json'))('fflate').unzipSync(readFileSync(process.env.IMAGE_TEXT_SAVE_ZIP??resolve('../rpg-web/local/feedback/phase2-final/saves.zip')))).map(([path,bytes])=>{
   if(!path.startsWith('saves/')||path.split('/').some(part=>!part||part==='..'||part==='.')||path.includes('\\'))throw Error('허용되지 않는 시험 세이브 경로');
   return [path,Buffer.from(bytes).toString('base64')];
 })));
 await page.bringToFront();await page.locator('#start').tap();
 if(process.env.IMAGE_TEXT_MUTANT==='1'){
   await page.waitForFunction(()=>/Image text atlas header regression/.test(localStorage.getItem('dbz-diag')??''),{},{timeout:180000});
   await shot('expected-regression');throw Error('예상한 HP/KI/LV/NO 회귀를 코어에서 탐지함');
 }
 await page.waitForFunction(()=>/Font ready:/.test(localStorage.getItem('dbz-diag')??''),{},{timeout:180000});
 await page.waitForTimeout(2000);await shot('title');
 console.log('READY',name);if(!await page.evaluate(()=>crossOriginIsolated))throw Error('격리 환경이 아님');
 const steps=process.argv.find(value=>value.startsWith('--steps='))?.slice(8);
 const input=steps?JSON.parse(readFileSync(resolve(steps),'utf8')).map(step=>JSON.stringify(step)):createInterface({input:process.stdin,terminal:false});
 for await(const line of input){if(line==='quit')break;if(!line.trim())continue;try{await page.bringToFront();const c=JSON.parse(line);appendFileSync(out+'/actions.jsonl',JSON.stringify(c)+'\n');
 if(c.key){await page.keyboard.down(c.key);await page.waitForTimeout(c.hold??120);await page.keyboard.up(c.key);}
 if(c.title||c.field){
   const marker=c.title?'Image text rendered: 数字英語':'Image text rendered: メニュー文字関係';
   for(let attempt=0;!await page.evaluate(marker=>(localStorage.getItem('dbz-diag')??'').includes(marker),marker);attempt++){
     if(attempt>=45)throw Error('화면 전환 시간 초과: '+marker);
     await page.keyboard.down('z');await page.waitForTimeout(600);await page.keyboard.up('z');await page.waitForTimeout(1600);
   }
   await page.waitForTimeout(5000);
 }
 if(c.repeat)for(let i=0;i<c.repeat;i++){await page.keyboard.down(c.repeatKey??'z');await page.waitForTimeout(140);await page.keyboard.up(c.repeatKey??'z');await page.waitForTimeout(c.interval??600);}
 if(c.tap)await page.locator(c.tap).tap();if(c.wait)await page.waitForTimeout(c.wait);if(c.shot)await shot(c.shot);
 if(c.verify){
   const expected=name.includes('basic')?[640,480]:[1280,960];
   for(const scene of ['title-menu','menu','status']){
     const s=shots[scene];if(!s||s.dpr!==3||s.canvas.width!==expected[0]||s.canvas.height!==expected[1])throw Error('화면 배율 검증 실패: '+scene);
   }
   const runtime=readFileSync(out+'/runner-log.txt','utf8');
   for(const marker of ['Image text parser probes passed','Image text atlas header probes passed','Image text rendered: 文字_Z3','Image text rendered: 数字英語','Image text rendered: メニュー文字関係'])if(!runtime.includes(marker))throw Error('코어 검증 로그 없음: '+marker);
   writeFileSync(out+'/assertions.json',JSON.stringify({passed:true,viewport:[390,844],dpr:3,canvas:expected,scenes:['title-menu','menu','status'],parserProbe:true,atlasRendering:true},null,2));
 }
 console.log('RESULT',c.eval?await page.evaluate(c.eval):true);
 }catch(e){console.log('ERROR',e.message);process.exitCode=1;}}
 if(!steps)input.close();
}finally{await context.close();await browser.close();}
