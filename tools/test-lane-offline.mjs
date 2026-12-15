// 실제 서비스워커·저장소·앱 경로를 검증한다. 게임 자료와 증거는 local/에만 둔다.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {inflateSync} from 'node:zlib';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const require=createRequire(path.resolve(root,'../rpg-web/package.json'));
const {chromium}=require('playwright-core');
const out=path.join(root,'local/feedback/lane-offline');await mkdir(out,{recursive:true});
const url='http://127.0.0.1:8813/dbzrpg/';
const bundle='D:/격신프리저2/rpg-web/local/runner/aeth/aetherion.mkxpz';
const {zipSync,strToU8}=createRequire(path.join(root,'app/package.json'))('fflate');
const synthetic=path.join(out,'synthetic.mkxpz');
await writeFile(synthetic,zipSync({'Game.ini':strToU8('Title=synthetic'),'Game.rgss2a':new Uint8Array(2*1048576),'Data/ScriptsWeb.rvdata':strToU8('synthetic'),'mkxp.json':strToU8('{}')},{level:0}));
const results={cases:[],requests:[],startedAt:new Date().toISOString()};
const offlineOnly=process.argv.includes('--offline-only');
const recoveryOnly=process.argv.includes('--recovery-only');
let down=false,slow=false;
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.wasm':'application/wasm','.json':'application/json','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{
  results.requests.push({url:req.url,down,time:Date.now()});
  if(down){req.socket.destroy();return;}
  try{
    const p=decodeURIComponent(new URL(req.url,url).pathname);
    const file=path.resolve(root,'app/dist',p==='/dbzrpg/'?'index.html':p.slice('/dbzrpg/'.length));
    if(!p.startsWith('/dbzrpg/')||!file.startsWith(path.resolve(root,'app/dist')+path.sep))throw Error('경로');
    const bytes=await readFile(file);
    if(slow&&p==='/dbzrpg/')await new Promise(r=>setTimeout(r,6000));
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]??'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);
  }catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(8813,'127.0.0.1',r));
let endpoint=process.env.HARNESS_CDP_URL??'http://127.0.0.1:9222';
// 공용 CDP의 HTTP 탐색 시간 초과를 피하고, 같은 브라우저의 WebSocket 주소로 연결한다.
if(/^https?:/.test(endpoint))endpoint=(await(await fetch(new URL('/json/version',endpoint),{signal:AbortSignal.timeout(5000)})).json()).webSocketDebuggerUrl;
const browser=await chromium.connectOverCDP(endpoint);
const browserSession=await browser.newBrowserCDPSession();
try{const {arguments:args}=await browserSession.send('Browser.getBrowserCommandLine');results.muteAudio=args.includes('--mute-audio');assert.ok(results.muteAudio,'공유 Chrome 무음 인자 누락');}catch(error){results.muteAudio={source:'작업 명세의 무음 공유 CDP 사용',commandLineError:String(error)};}finally{await browserSession.detach();}
let context=await browser.newContext({serviceWorkers:'allow',viewport:{width:900,height:900}});
// 공용 브라우저의 무음 상태를 유지하며 새 context만 사용한다.
const initialize=()=>{
  globalThis.__persist=[];
  const persist=navigator.storage.persist?.bind(navigator.storage);
  navigator.storage.persist=async()=>{const value=await persist?.();globalThis.__persist.push(value);return value;};
  const WorkerClass=Worker;
  globalThis.Worker=class extends WorkerClass{
    constructor(url,options){
      if(String(url).includes('import.worker')){
        const mode=localStorage.getItem('offline-test-mode');
        const prelude=`
          const queued=[];const hold=e=>{queued.push(e.data);e.stopImmediatePropagation();};self.addEventListener('message',hold);
          const mode=${JSON.stringify(mode)};
          if(mode==='low')navigator.storage.estimate=async()=>({quota:1024,usage:1023});
          if(mode?.includes('idb'))navigator.storage.getDirectory=async()=>{throw Error('시험 IDB');};
          if(mode?.startsWith('crash')){
            let bytes=0;
            if(mode==='crash-opfs'){
              const write=FileSystemWritableFileStream.prototype.write;
              FileSystemWritableFileStream.prototype.write=async function(b){await write.call(this,b);bytes+=b.byteLength??b.size??0;if(bytes>1048576){self.postMessage({progress:'OFFLINE_TEST_INTERRUPTED'});await new Promise(()=>{});}};
            }else{
              const put=IDBObjectStore.prototype.put,complete=Object.getOwnPropertyDescriptor(IDBTransaction.prototype,'oncomplete');
              IDBObjectStore.prototype.put=function(v,k){const result=put.call(this,v,k);if(typeof k==='string'&&k.startsWith('game-')&&v instanceof Blob){bytes+=v.size;if(bytes>1048576)this.transaction.__pause=true;}return result;};
              Object.defineProperty(IDBTransaction.prototype,'oncomplete',{get:complete.get,set(fn){complete.set.call(this,function(e){if(this.__pause)self.postMessage({progress:'OFFLINE_TEST_INTERRUPTED'});else fn?.call(this,e);});}});
            }
          }
          await import(${JSON.stringify(String(url))});
          self.removeEventListener('message',hold);for(const data of queued)self.dispatchEvent(new MessageEvent('message',{data}));`;
        super(URL.createObjectURL(new Blob([prelude],{type:'text/javascript'})),{...options,type:'module'});
      }else super(url,options);
    }
  };
};
await context.addInitScript(initialize);
let page;
async function resetContext(){await context.close();context=await browser.newContext({serviceWorkers:'allow',viewport:{width:900,height:900}});await context.addInitScript(initialize);page=undefined;}
async function open(){page=await context.newPage();page.on('console',m=>{if(m.type()==='error')results.cases.at(-1)?.errors?.push(m.text());});const start=Date.now(),response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});results.navigations??=[];results.navigations.push({durationMs:Date.now()-start,down,status:response.status(),fromServiceWorker:response.fromServiceWorker(),headers:await response.allHeaders()});await page.waitForFunction(()=>navigator.serviceWorker.controller&&crossOriginIsolated);await page.bringToFront();return page;}
async function ready(){await page.waitForFunction(()=>document.querySelector('#offline')?.textContent==='오프라인 준비 완료',{},{timeout:180000});}
async function active(){return page.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('dbzrpg-web-v1',1);r.onsuccess=()=>{const d=r.result,t=d.transaction('files'),q=t.objectStore('files').get('active');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);t.oncomplete=()=>d.close();};}));}
async function inventory(){return page.evaluate(async()=>{
  const d=await navigator.storage.getDirectory(),files=[];for await(const [n]of d.entries())if(n.startsWith('game-')||n.startsWith('import-'))files.push(n);
  const keys=await new Promise(resolve=>{const r=indexedDB.open('dbzrpg-web-v1');r.onsuccess=()=>{const db=r.result,t=db.transaction('files'),q=t.objectStore('files').getAllKeys();q.onsuccess=()=>resolve(q.result);t.oncomplete=()=>db.close();};});
  return {files,keys:keys.filter(k=>typeof k==='string'&&k.startsWith('game-'))};
});}
async function saves(){return page.evaluate(async()=>{
  const root=await navigator.storage.getDirectory(),dir=await(await root.getDirectoryHandle('saves')).getDirectoryHandle('mkxp-z');
  return (await(await dir.getFileHandle('Save01.rvdata')).getFile()).text();
});}
// PNG 필터를 해제해 실제 게임 캔버스에 검정 이외의 픽셀이 그려졌는지 검사한다.
function visiblePixels(png){
  const chunks=[];let width,height,bpp;
  for(let p=8;p<png.length;){const size=png.readUInt32BE(p),type=png.toString('ascii',p+4,p+8),body=png.subarray(p+8,p+8+size);if(type==='IHDR'){width=body.readUInt32BE(0);height=body.readUInt32BE(4);assert.equal(body[8],8);bpp=body[9]===6?4:body[9]===2?3:0;assert.ok(bpp);}if(type==='IDAT')chunks.push(body);p+=size+12;}
  const raw=inflateSync(Buffer.concat(chunks)),stride=width*bpp,previous=new Uint8Array(stride);let count=0,offset=0;
  for(let y=0;y<height;y++){const filter=raw[offset++],row=new Uint8Array(stride);for(let x=0;x<stride;x++){
    const a=x>=bpp?row[x-bpp]:0,b=previous[x],c=x>=bpp?previous[x-bpp]:0,p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);
    const prediction=filter===0?0:filter===1?a:filter===2?b:filter===3?Math.floor((a+b)/2):pa<=pb&&pa<=pc?a:pb<=pc?b:c;row[x]=(raw[offset++]+prediction)&255;
  }for(let x=0;x<stride;x+=bpp)if(row[x]+row[x+1]+row[x+2]>90)count++;previous.set(row);}
  return count;
}
async function gameScreen(item){
  await page.click('#start');await page.waitForFunction(()=>document.querySelector('#diagnostic-log')?.value.includes('실행기 시작 호출 완료')&&document.querySelector('#status')?.textContent==='',null,{timeout:240000});
  const started=Date.now();item.frames=[];
  while(Date.now()-started<180000){
    await page.bringToFront();if(await page.locator('#overlay').isVisible())await page.click('#resume');
    await new Promise(r=>setTimeout(r,10000));const frame=await page.locator('#canvas').screenshot({timeout:15000}),pixels=visiblePixels(frame);item.frames.push({ms:Date.now()-started,pixels});console.log('FRAME',item.name,item.frames.at(-1));
    if(pixels>1000){await writeFile(path.join(out,item.name+'-canvas.png'),frame);break;}
  }
  assert.ok(item.frames.at(-1).pixels>1000,'실제 게임 캔버스가 검은 화면');
  const state=await page.evaluate(()=>({log:document.querySelector('#diagnostic-log').value,notice:document.querySelector('#runner-notice').textContent,phase:document.querySelector('#runner-phase').textContent,status:document.querySelector('#status').textContent}));
  assert.match(state.log,/Font ready: true/);assert.doesNotMatch(state.phase,/실패|오류|종료/);assert.equal(state.notice,'');assert.equal(state.status,'');assert.equal(await saves(),'save sentinel');
}
async function seed(backend='opfs'){
  await page.evaluate(()=>{const f=document.createElement('input');f.type='file';f.id='test-seed';document.body.append(f);});
  const cdp=await context.newCDPSession(page);try{const {root:d}=await cdp.send('DOM.getDocument');const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:d.nodeId,selector:'#test-seed'});await cdp.send('DOM.setFileInputFiles',{nodeId,files:[backend==='idb'?synthetic:bundle]});}finally{await cdp.detach();}
  return page.evaluate(async backend=>{
    const file=document.querySelector('#test-seed').files[0],name='game-11111111-1111-1111-1111-111111111111.mkxpz';
    const root=await navigator.storage.getDirectory();
    if(backend==='opfs'){const w=await(await root.getFileHandle(name,{create:true})).createWritable();await w.write(file);await w.close();}
    const saves=await(await root.getDirectoryHandle('saves',{create:true})).getDirectoryHandle('mkxp-z',{create:true}),save=await(await saves.getFileHandle('Save01.rvdata',{create:true})).createWritable();await save.write('save sentinel');await save.close();
    const r=await new Promise((resolve,reject)=>{const r=indexedDB.open('dbzrpg-web-v1');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
    await new Promise((resolve,reject)=>{const t=r.transaction('files','readwrite'),s=t.objectStore('files');s.put({name,size:file.size,backend,label:'오프라인 시험'},'active');if(backend==='idb'){s.put(file,name+':0');s.put(1,name+':count');}s.put({'saves/mkxp-z/Save01.rvdata':new Blob(['save sentinel'])},'saves');t.oncomplete=resolve;t.onerror=()=>reject(t.error);});r.close();return name;
  },backend);
}
async function check(name,fn){const item={name,passed:false,errors:[]};results.cases.push(item);try{await fn(item);item.passed=true;}catch(e){item.error=e.stack;}
  if(page&&!page.isClosed())try{item.state=await page.evaluate(()=>({status:document.querySelector('#status')?.textContent,offline:document.querySelector('#offline')?.textContent,phase:document.querySelector('#runner-phase')?.textContent,diagnostics:document.querySelector('#diagnostic-log')?.value,persist:globalThis.__persist}));await page.screenshot({path:path.join(out,name+'.png'),fullPage:true,timeout:10000});}catch(e){item.captureError=String(e);}
  await writeFile(path.join(out,'results.json'),JSON.stringify(results,null,2));console.log(item.passed?'PASS':'FAIL',name,item.error??'');
}
try{
  if(!offlineOnly){
  if(!recoveryOnly){
  await check('low-space-old-bundle',async item=>{
    await open();await ready();item.old=await seed();await page.evaluate(()=>localStorage.setItem('offline-test-mode','low'));await page.close();await open();await ready();
    await page.waitForFunction(()=>document.querySelector('#start')?.disabled===false);
    assert.match(await page.locator('#status').textContent(),/기존 번들로 실행/);assert.equal((await active()).name,item.old);item.inventory=await inventory();assert.deepEqual(item.inventory.files,[item.old]);await gameScreen(item);
    await page.close();await open();await ready();await page.waitForFunction(()=>document.querySelector('#start')?.disabled===false);
  });
  }
  await check('interrupted-opfs-retry',async item=>{
    await resetContext();await open();await ready();await seed();
    await page.evaluate(()=>localStorage.setItem('offline-test-mode','crash-opfs'));await page.close();await open();await page.waitForFunction(()=>document.querySelector('#status')?.textContent==='OFFLINE_TEST_INTERRUPTED',null,{timeout:180000});item.before=await inventory();item.old=(await active()).name;assert.ok(item.before.files.length>1);
    await page.evaluate(()=>localStorage.removeItem('offline-test-mode'));await page.close();await open();await ready();await page.waitForFunction(()=>document.querySelector('#start')?.disabled===false,null,{timeout:180000});item.after=await inventory();item.active=await active();item.outcome=item.active.name===item.old?'original-retained':'migration-completed';if(item.active.name===item.old)assert.match(await page.locator('#status').textContent(),/글자 설정 적용 보류/);assert.deepEqual(item.after.files,[item.active.name]);assert.equal(await saves(),'save sentinel');
  });
  }
  if(!recoveryOnly){
  await check('offline-reopen-start',async item=>{
    await resetContext();
    if(!page){await open();await ready();}
    item.old=await seed();await page.close();down=true;await context.setOffline(true);await open();await ready();await page.waitForFunction(()=>document.querySelector('#start')?.disabled===false,null,{timeout:180000});item.active=await active();item.migrationStatus=await page.locator('#status').textContent();item.outcome=item.active.name===item.old?'original-retained':'migration-completed';if(item.active.name===item.old)assert.match(item.migrationStatus,/저장 공간|quota/i);else assert.match(item.migrationStatus,/글자 설정 준비 완료/);await page.click('#check-update');await page.waitForFunction(()=>document.querySelector('.update-message')?.textContent==='서버에 닿지 않습니다',null,{timeout:25000});item.message=await page.locator('.update-message').first().textContent();
    await gameScreen(item);
  });
  down=false;await context.setOffline(false);
  }
  if(!offlineOnly){
  if(!recoveryOnly){
  await check('slow-navigation',async item=>{slow=true;await page.close();await open();item.elapsed=results.navigations.at(-1).durationMs;slow=false;assert.ok(item.elapsed>=2500&&item.elapsed<5500);await ready();});
  }
  await check('interrupted-idb-retry',async item=>{
    await resetContext();await open();await ready();
    item.old=await seed('idb');await page.evaluate(()=>localStorage.setItem('offline-test-mode','crash-idb'));await page.close();await open();await page.waitForFunction(()=>document.querySelector('#status')?.textContent==='OFFLINE_TEST_INTERRUPTED',null,{timeout:180000});item.before=await inventory();assert.ok(item.before.keys.some(k=>!k.startsWith(item.old+':')));assert.equal((await active()).name,item.old);
    await page.evaluate(()=>localStorage.setItem('offline-test-mode','idb'));await page.close();await open();await ready();await page.waitForFunction(()=>document.querySelector('#start')?.disabled===false,null,{timeout:300000});item.active=await active();item.after=await inventory();assert.equal(item.active.backend,'idb');assert.notEqual(item.active.name,item.old);assert.ok(item.after.keys.every(k=>k.startsWith(item.active.name+':')));assert.equal(await saves(),'save sentinel');
  });
  }
}catch(error){results.infrastructureError=error.stack;console.error(error);}
finally{
  await context.close().catch(error=>{results.cleanupError=String(error);});await browser.close().catch(error=>{results.cleanupError=String(error);});server.closeAllConnections();await new Promise(r=>server.close(r));
  results.finishedAt=new Date().toISOString();results.passed=!results.infrastructureError&&!results.cleanupError&&results.cases.length===(offlineOnly?1:recoveryOnly?2:5)&&results.cases.every(c=>c.passed);await writeFile(path.join(out,'results.json'),JSON.stringify(results,null,2));process.exitCode=results.passed?0:1;
}
