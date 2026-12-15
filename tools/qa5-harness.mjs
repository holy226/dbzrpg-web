// QA5의 실제 번들 수명 주기를 독립 무음 context에서 반복한다. 자료는 local에만 쓴다.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdirSync,writeFileSync,appendFileSync,readFileSync} from 'node:fs';
import {installLoadingMute} from './loading-harness.mjs';
const {chromium}=createRequire(resolve('../rpg-web/package.json'))('playwright-core');
const out=resolve(process.env.QA5_OUT??'local/feedback/qa5/before-v2');mkdirSync(out,{recursive:true});
const bundle=resolve('D:/격신프리저2/rpg-web/local/runner/aeth/aetherion.mkxpz');
const browser=await chromium.connectOverCDP(process.env.HARNESS_CDP_URL??'http://127.0.0.1:9222');
const results=[];let context;
try{
 for(const scenario of (process.env.QA5_SCENARIOS??'import,reimport,migration').split(','))for(let trial=1;trial<=3;trial++){
  const id=`${scenario}-${trial}`,dir=out+'/'+id;mkdirSync(dir,{recursive:true});
  context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const page=await context.newPage(),errors=[];
  await page.goto('chrome://version');const command=await page.locator('#command_line').textContent();
  if(!command.includes('--mute-audio'))throw Error('공유 Chrome 무음 인자 없음');
  writeFileSync(out+'/chrome-command.txt',command);
  await context.addInitScript(installLoadingMute);
  await context.addInitScript(()=>{
   const p=globalThis.__qa5={document:crypto.randomUUID(),memories:[],workers:[],draws:0};
   const docs=JSON.parse(sessionStorage.getItem('qa5-documents')??'[]');docs.push(p.document);sessionStorage.setItem('qa5-documents',JSON.stringify(docs));
   WebAssembly.Memory=new Proxy(WebAssembly.Memory,{construct(t,a){const m=Reflect.construct(t,a);p.memories.push(m);return m;}});
   Worker=new Proxy(Worker,{construct(t,a){const w=Reflect.construct(t,a),row={url:String(a[0]),terminated:false};p.workers.push(row);const end=w.terminate.bind(w);w.terminate=()=>{row.terminated=true;end();};return w;}});
   for(const C of [globalThis.WebGLRenderingContext,globalThis.WebGL2RenderingContext])if(C)for(const n of ['drawArrays','drawElements']){const orig=C.prototype[n];C.prototype[n]=function(...a){p.draws++;return orig.apply(this,a);};}
  });
  page.on('console',m=>{appendFileSync(dir+'/console.jsonl',JSON.stringify({at:Date.now(),type:m.type(),text:m.text()})+'\n');if(/memory access out of bounds|Aborted\(|Game threw an exception/.test(m.text()))errors.push(m.text());});
  page.on('pageerror',e=>{errors.push(e.stack);appendFileSync(dir+'/errors.txt',e.stack+'\n');});
  const cdp=await context.newCDPSession(page);
  // 공유 Chrome의 작은 시험 quota를 이 context/원점에서만 늘린다. 옛 파일과 새 파일이 함께 필요하다.
  await cdp.send('Storage.overrideQuotaForOrigin',{origin:'http://127.0.0.1:8826',quotaSize:4*1024**3});
  const ready=()=>page.waitForFunction(()=>{const b=document.querySelector('#start');return b&&!b.disabled&&!b.closest('[hidden]');},null,{timeout:300000});
  const reload=async()=>{
   const old=await page.evaluate(()=>{const id=__qa5.document;setTimeout(()=>location.reload(),0);return id;});
   await page.waitForFunction(id=>globalThis.__qa5?.document&&__qa5.document!==id,old,{timeout:120000});await ready();
  };
  const snapshot=()=>page.evaluate(async()=>{
   const root=await navigator.storage.getDirectory(),files=[];
   for await(const[n,h]of root.entries())if(h.kind==='file')files.push({name:n,size:(await h.getFile()).size});
   const db=await new Promise((res,rej)=>{const r=indexedDB.open('dbzrpg-web-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});
   const active=await new Promise(res=>{const r=db.transaction('files').objectStore('files').get('active');r.onsuccess=()=>res(r.result);});db.close();
   return {document:__qa5.document,documents:JSON.parse(sessionStorage.getItem('qa5-documents')??'[]'),memories:__qa5.memories.map(m=>m.buffer.byteLength),workers:__qa5.workers,draws:__qa5.draws,files,active,locks:await navigator.locks.query(),phase:document.querySelector('#runner-phase').textContent,status:document.querySelector('#status').textContent,performance:document.querySelector('#diagnostic-performance').textContent,diagnostic:document.querySelector('#diagnostic-log').value};
  });
  const select=async(selector)=>{const{root}=await cdp.send('DOM.getDocument');const{nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector});await cdp.send('DOM.setFileInputFiles',{nodeId,files:[bundle]});};
  const importGame=async()=>{
   if(await page.locator('#ready').isVisible()){await page.locator('#ready details').evaluate(e=>e.open=true);await page.click('#replace');}
   await page.locator('#setup details').evaluate(e=>e.open=true);await select('#bundle');await ready();
  };
  await page.goto('http://127.0.0.1:8826/dbzrpg/');
  await page.waitForFunction(()=>document.querySelector('#offline')?.textContent==='오프라인 준비 완료',null,{timeout:120000});
  let operationDocument,operationDocuments;
  if(scenario==='migration'){
   await page.evaluate(()=>{const i=document.createElement('input');i.type='file';i.id='seed';document.body.append(i);});await select('#seed');
   await page.evaluate(async()=>{
    const f=document.querySelector('#seed').files[0],root=await navigator.storage.getDirectory(),name='game-'+crypto.randomUUID()+'.mkxpz';const w=await(await root.getFileHandle(name,{create:true})).createWritable();await f.stream().pipeTo(w);
    const db=await new Promise(res=>{const r=indexedDB.open('dbzrpg-web-v1',1);r.onsuccess=()=>res(r.result);});await new Promise(res=>{const t=db.transaction('files','readwrite');t.objectStore('files').put({name,size:f.size,backend:'opfs',label:'QA5 옛 번들'},'active');t.oncomplete=res;});db.close();
   });
   const old=await snapshot();operationDocument=old.document;operationDocuments=old.documents.length+1;
   writeFileSync(dir+'/old.json',JSON.stringify(old,null,2));await reload();
  }else{
   operationDocument=await page.evaluate(()=>__qa5.document);operationDocuments=(await snapshot()).documents.length;
   await importGame();
   if(scenario==='reimport'){await reload();const old=await snapshot();operationDocument=old.document;operationDocuments=old.documents.length;writeFileSync(dir+'/old.json',JSON.stringify(old,null,2));await importGame();}
  }
  const pre=await snapshot();writeFileSync(dir+'/pre-start.json',JSON.stringify(pre,null,2));
  if(scenario!=='import'){
   const old=JSON.parse(readFileSync(dir+'/old.json','utf8'));
   if(pre.active.name===old.active.name)throw Error('실제 게임 파일 교체가 완료되지 않았습니다.');
  }
  const began=Date.now();await page.click('#start');let success=false,last;
  while(Date.now()-began<120000){
   last=await snapshot();appendFileSync(dir+'/samples.jsonl',JSON.stringify({elapsed:Date.now()-began,...last})+'\n');
   // 실제 그리기는 코어 워커에서 수행하므로 메인 전역 WebGL 계측은 판정에 쓰지 않는다.
   if(/^[1-9][\d.]* FPS/.test(last.performance)&&last.diagnostic.split('\n').some(l=>!l.startsWith('[이전 실행]')&&l.includes('Found display driver'))){success=true;break;}
   await page.waitForTimeout(2000);
  }
  await page.waitForTimeout(2000);await page.locator('#canvas').screenshot({path:dir+'/canvas.png'});
  writeFileSync(dir+'/final.json',JSON.stringify(await snapshot(),null,2));
  const automaticReloads=pre.documents.length-operationDocuments;
  const final=await snapshot();
  if(final.diagnostic.split('\n').some(l=>!l.startsWith('[이전 실행]')&&/memory access out of bounds|Aborted\(|Game threw an exception/.test(l)))errors.push('현재 실행 진단의 런타임 오류');
  const activeMatches=pre.files.some(f=>f.name===pre.active.name&&f.size===pre.active.size);
  const result={id,success:success&&!errors.length&&activeMatches,elapsed:Date.now()-began,automaticReloads,operationDocument,startDocument:pre.document,documentChangedDuringStart:pre.document!==last.document,performance:last.performance,memories:last.memories,activeMatches,errors};
  if(process.env.QA5_EXPECT_RELOAD==='1'&&automaticReloads!==1)result.success=false;
  results.push(result);
  writeFileSync(out+'/results.json',JSON.stringify(results,null,2));console.log(JSON.stringify(result));
  await context.close();context=undefined;
 }
}finally{await context?.close();await browser.close();}
if(results.some(r=>!r.success))process.exitCode=1;
