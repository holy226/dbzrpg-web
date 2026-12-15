// 실행 중인 자기 레인 탭에서 생성 번들의 CRC·PNG 크기·원본 항목 보존을 읽기만 검사한다.
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
const {chromium}=createRequire('D:/격신프리저2/rpg-web/package.json')('playwright-core');
const browser=await chromium.connectOverCDP('http://127.0.0.1:9222');
try{
 let page;
 for(const p of browser.contexts().flatMap(c=>c.pages()))if(p.url()==='http://127.0.0.1:8815/dbzrpg/'&&await p.locator('#bundle').evaluate(e=>e.files?.length>0).catch(()=>false))page=p;
 if(!page)throw Error('실행 중인 레인 탭이 없습니다.');
 const report=await page.evaluate(async()=>{
  const {ZipReader}=await import('http://127.0.0.1:8816/src/archive.ts');
  const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('dbzrpg-web-v1');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
  const record=await new Promise(resolve=>{const r=db.transaction('files').objectStore('files').get('active');r.onsuccess=()=>resolve(r.result);});db.close();
  const root=await navigator.storage.getDirectory(),file=await(await root.getFileHandle(record.name)).getFile();
  const reader=await ZipReader.open(file),configEntry=reader.entries.find(e=>e.name==='mkxp.json');
  const config=JSON.parse(new TextDecoder().decode(await reader.read(configEntry)));
  const {migrateDisplayBundle}=await import('http://127.0.0.1:8816/src/display-migration.ts');
  const unchangedRecord=await migrateDisplayBundle(record,'high',async()=>{throw Error('이미 적용된 번들의 불필요한 재생성');},()=>{});
  if(unchangedRecord.name!==record.name)throw Error('이미 적용된 번들을 다시 썼습니다.');
  const images=[];
  for(const name of config.webHiresSources){
   const entry=reader.entries.find(e=>e.name==='Hires/'+name),bytes=await reader.read(entry);
   const bitmap=await createImageBitmap(new Blob([bytes]));
   images.push({name:entry.name,bytes:bytes.length,width:bitmap.width,height:bitmap.height,crc:entry.crc});bitmap.close();
  }
  const original=await ZipReader.open(document.querySelector('#bundle').files[0]);
  const unchanged=['Game.rgss2a','Game.ini','Data/ScriptsWeb.rvdata'];
  for(const name of unchanged){const a=original.entries.find(e=>e.name===name),b=reader.entries.find(e=>e.name===name);if(a.crc!==b.crc||a.size!==b.size)throw Error('원본 변경: '+name);}
  const saves=[];
  async function walk(dir,path=''){
   for await(const [name,h]of dir){const p=path+name;if(h.kind==='directory')await walk(h,p+'/');else if(/Save1\.rvdata|WebSettings.ini/.test(p)){
    const f=await h.getFile(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer()))).map(v=>v.toString(16).padStart(2,'0')).join('');saves.push({path:p,bytes:f.size,sha256:hash});
   }}
  }await walk(root);
  return {record,config,images,unchanged,idempotentMigration:true,uniqueEntries:new Set(reader.entries.map(e=>e.name)).size===reader.entries.length,saves,canvas:{width:document.querySelector('canvas').width,height:document.querySelector('canvas').height},runtimeHires:document.querySelector('#diagnostic-log').value.split('\n').filter(s=>s.includes('[web-hires]'))};
 });
 writeFileSync('local/feedback/lane-hires-images/game/verification.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser.close();}
