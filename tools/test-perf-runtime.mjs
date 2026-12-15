// 게임 자료 없는 제품 preload와 실제 진단·예약 UI의 연결을 검증한다.
import {readFileSync,readdirSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {installLoadingMute} from './loading-harness.mjs';
const run=process.argv[2]??'runtime-contract';if(!/^[\w-]+$/.test(run))throw Error('잘못된 시험 이름');
const out=resolve('local/feedback/lane-perf/'+run);if(existsSync(out))throw Error('기존 증거 덮어쓰기 금지: 다른 시험 이름을 지정하세요.');mkdirSync(out);
const pkg=['app/node_modules/playwright-core/index.mjs','../rpg-web/node_modules/playwright-core/index.mjs'].map(p=>resolve(p)).find(existsSync);
const {chromium}=await import(pathToFileURL(pkg).href),browser=await chromium.connectOverCDP(process.env.HARNESS_CDP_URL??'http://127.0.0.1:9222');
const context=await browser.newContext({serviceWorkers:'block',viewport:{width:640,height:900}});await context.addInitScript(installLoadingMute);
const asset=readdirSync('app/dist/assets').find(p=>/^index-.*\.js$/.test(p)),source=readFileSync('app/dist/assets/'+asset,'utf8');assert.equal(source.split('await this.instance.start(),').length,2);
await context.route('**/assets/'+asset,r=>r.fulfill({body:source.replace('await this.instance.start(),','await this.instance.start(),window.perfRunner=this,'),contentType:'text/javascript'}));
const page=await context.newPage(),result={errors:[]};page.on('pageerror',e=>result.errors.push(e.message));
async function stored(){return page.evaluate(async()=>{const db=await new Promise(ok=>{const q=indexedDB.open('dbzrpg-web-v1',1);q.onsuccess=()=>ok(q.result);});try{return await new Promise(ok=>{const q=db.transaction('files').objectStore('files').get('text-quality');q.onsuccess=()=>ok(q.result??null);});}finally{db.close();}});}
try{
 await page.goto('http://127.0.0.1:8814/dbzrpg/');
 await page.evaluate(async()=>{
  const response=await fetch('__perf/final.mkxpz'),blob=await response.blob(),root=await navigator.storage.getDirectory(),name='contract.mkxpz';
  const w=await(await root.getFileHandle(name,{create:true})).createWritable();await w.write(blob);await w.close();
  const db=await new Promise(ok=>{const q=indexedDB.open('dbzrpg-web-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('files');q.onsuccess=()=>ok(q.result);});
  await new Promise(ok=>{const t=db.transaction('files','readwrite');t.objectStore('files').put({name,size:blob.size,backend:'opfs',label:'게임 자료 없는 계약 시험'},'active');t.oncomplete=ok;});db.close();
 });
 await page.reload();await page.waitForFunction(()=>!document.querySelector('#start').disabled,null,{timeout:60000});await page.locator('#start').click();
 await page.waitForFunction(()=>document.querySelector('#diagnostic-log').value.includes('[PERF_CONTRACT_PASSED]'),null,{timeout:120000});
 const log=await page.locator('#diagnostic-log').inputValue();assert.match(log,/\[WP_FRAME\]\s+60\s+2000/);assert(log.match(/\[WP_RESET\]/g).length>=2);assert(!log.includes('[WP_OP]'));
 await page.evaluate(()=>{for(let i=0;i<11;i++)window.perfRunner.instance.getEmscripten().Module.print('[WP_FRAME]\t30\t2000\tScene_Map');});
 await page.locator('#performance-suggestion').waitFor({state:'visible'});assert.equal(await stored(),null);
 await page.locator('#performance-dismiss').click();await page.evaluate(()=>{for(let i=0;i<12;i++)window.perfRunner.instance.getEmscripten().Module.print('[WP_FRAME]\t30\t2000\tScene_Map');});await page.waitForTimeout(100);assert(!await page.locator('#performance-suggestion').isVisible());assert.equal(await stored(),null);
 // 새 실행에서만 다시 제안되므로 페이지를 새로 열어 수락 경로를 검사한다.
 await page.reload();await page.waitForFunction(()=>!document.querySelector('#start').disabled);await page.locator('#start').click();await page.waitForFunction(()=>window.perfRunner&&document.querySelector('#diagnostic-log').value.split('\n').some(l=>!l.startsWith('[이전 실행]')&&l.includes('[PERF_CONTRACT_PASSED]')),null,{timeout:120000});
 await page.evaluate(()=>{for(let i=0;i<11;i++)window.perfRunner.instance.getEmscripten().Module.print('[WP_FRAME]\t30\t2000\tScene_Map');});await page.locator('#performance-suggestion').waitFor({state:'visible'});
 await page.locator('#performance-accept').click();await page.waitForFunction(()=>document.querySelector('#text-quality').value==='basic');assert.equal(await stored(),'basic');
 assert.deepEqual(await page.locator('#canvas').evaluate(c=>[c.width,c.height]),[1280,960]);
 await page.locator('#pause').click();await page.locator('#open-diagnostics').click();result.diagnostics=await page.locator('#diagnostic-performance').textContent();await page.screenshot({path:out+'/diagnostics.png'});
 assert.equal(result.errors.length,0);result.status='passed';result.audio=await page.evaluate(()=>globalThis.__lpMute);
}catch(e){result.errors.push(e.stack);result.status='failed';process.exitCode=1;console.error(e.stack);}
finally{writeFileSync(out+'/runner-log.txt',await page.locator('#diagnostic-log').inputValue().catch(String));await context.close();await browser.close();result.contextClosed=true;result.cdpDisconnected=!browser.isConnected();writeFileSync(out+'/result.json',JSON.stringify(result,null,2));console.log(result.status);}
