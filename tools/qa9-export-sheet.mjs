// 시험 전용 context에서 생성된 사용자 시트를 local에만 추출한다.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {writeFileSync} from 'node:fs';
const {chromium}=createRequire(resolve('../rpg-web/package.json'))('playwright-core');
const browser=await chromium.connectOverCDP('http://127.0.0.1:9222');
try {
 const pages=browser.contexts().flatMap(c=>c.pages()).filter(p=>p.url().startsWith('http://127.0.0.1:8829'));
 if(pages.length!==1)throw Error('QA9 전용 페이지가 유일하지 않음');
 const data=await pages[0].evaluate(async()=>{
  const root=await navigator.storage.getDirectory();
  const db=await new Promise(resolve=>{const r=indexedDB.open('dbzrpg-web-v1');r.onsuccess=()=>resolve(r.result);});
  const record=await new Promise(resolve=>{const r=db.transaction('files').objectStore('files').get('active');r.onsuccess=()=>resolve(r.result);});db.close();
  const file=await(await root.getFileHandle(record.name)).getFile(),tail=new DataView(await file.slice(-22).arrayBuffer());
  const central=new Uint8Array(await file.slice(tail.getUint32(16,true),tail.getUint32(16,true)+tail.getUint32(12,true)).arrayBuffer());
  let p=0;
  while(p<central.length){
   const v=new DataView(central.buffer,p),n=v.getUint16(28,true),extra=v.getUint16(30,true),comment=v.getUint16(32,true),name=new TextDecoder().decode(central.slice(p+46,p+46+n));
   if(name==='Hires/Graphics/Pictures/カード関係.png'){
    const offset=v.getUint32(42,true),local=new DataView(await file.slice(offset,offset+30).arrayBuffer()),start=offset+30+local.getUint16(26,true)+local.getUint16(28,true);
    const blob=file.slice(start,start+v.getUint32(24,true));
    return await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(blob);});
   }p+=46+n+extra+comment;
  }throw Error('생성 시트 없음');
 });
 writeFileSync(resolve('local/feedback/qa9/'+(process.argv[2]??'before-sheet')+'.png'),Buffer.from(data,'base64'));
} finally {await browser.close();}
