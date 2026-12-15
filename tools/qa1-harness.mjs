// 공유 음소거 Chrome의 새 context에서 실제 코어와 가상 패드를 시험한다.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdirSync,writeFileSync,appendFileSync} from 'node:fs';
import {installLoadingMute} from './loading-harness.mjs';
const {chromium}=createRequire(resolve('../rpg-web/package.json'))('playwright-core');
const run=process.argv[2]??'before',out=resolve('local/feedback/qa1',run);
mkdirSync(out,{recursive:true});
const browser=await chromium.connectOverCDP('http://127.0.0.1:9222');
const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,serviceWorkers:'block'});
const page=await context.newPage(),result={run,viewport:[390,844],dpr:3,taps:[],errors:[]};
let log='';
page.on('console',m=>{log+=m.text()+'\n';appendFileSync(out+'/console.txt',m.text()+'\n');});
page.on('pageerror',e=>result.errors.push(e.stack));
const diagnostic=()=>page.evaluate(()=>localStorage.getItem('dbz-diag')??'');
const wait=marker=>page.waitForFunction(marker=>(localStorage.getItem('dbz-diag')??'').includes(marker),marker,{timeout:240000});
const shot=async name=>{await page.screenshot({path:out+'/'+name+'.png'});writeFileSync(out+'/diagnostic.txt',await diagnostic());};
try{
 await page.goto('chrome://version');result.chromeCommandLine=await page.locator('#command_line').textContent();
 if(!result.chromeCommandLine.includes('--mute-audio'))throw Error('Chrome 음소거 인자 없음');
 await context.addInitScript(installLoadingMute);
 await context.addInitScript(()=>{
   const d=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value'),seen=new Set(),output=console.log.bind(console);
   Object.defineProperty(HTMLTextAreaElement.prototype,'value',{...d,set(v){d.set.call(this,v);if(this.id==='diagnostic-log')for(const line of v.split('\n'))if(line.includes('[QA_')&&!seen.has(line)){seen.add(line);output(line);}}});
 });
 await context.route('**/*',async route=>{
  if(!['document','script'].includes(route.request().resourceType()))return route.continue();
  const response=await route.fetch();await route.fulfill({response,headers:{...response.headers(),'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'}});
 });
 await page.goto('http://127.0.0.1:8822/dbzrpg/');
 await page.locator('#bundle').waitFor({state:'attached'});
 const cdp=await context.newCDPSession(page),{root}=await cdp.send('DOM.getDocument');
 const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'#bundle'});
 await cdp.send('DOM.setFileInputFiles',{nodeId,files:[resolve('local/feedback/qa1/qa1.mkxpz')]});
 await page.locator('#start').waitFor({state:'visible',timeout:300000});
 await page.bringToFront();await page.locator('#start').tap();await wait('[QA_READY] menu');
 await page.waitForTimeout(600);await shot('01-menu-start');
 const client=await context.newCDPSession(page);
 async function tap(x,y,hold){
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
  await page.waitForTimeout(hold);
  await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.waitForTimeout(350);
 }
 const r=await page.locator('.dpad [data-control="down"]').boundingBox();
 for(const [label,x,y,hold] of [
   ...Array.from({length:5},()=>['center',r.x+r.width/2,r.y+r.height/2,30]),
   ...Array.from({length:5},()=>['edge',r.x+r.width-3,r.y+3,30]),
   ['jitter',r.x+r.width/2,r.y+r.height/2,180],
   ['natural',r.x+r.width/2,r.y+r.height/2,180],
   ['hold',r.x+r.width/2,r.y+r.height/2,850]
 ]){
   const before=log.match(/\[QA_CURSOR\][^\n]*/g)??[];
   if(label==='jitter'){
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
    await page.waitForTimeout(100);
    await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:r.x+r.width-3,y:r.y+3,id:1}]});
    await page.waitForTimeout(120);
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await page.waitForTimeout(350);
   }else await tap(x,y,hold);
   const after=log.match(/\[QA_CURSOR\][^\n]*/g)??[];
   result.taps.push({label,hold,x,y,changes:after.slice(before.length)});
 }
 await shot('02-menu-after-taps');
 const next=async()=>{await page.keyboard.down('z');await page.waitForTimeout(180);await page.keyboard.up('z');};
 await next();await wait('[QA_READY] speaker');await shot('03-speaker');
 await next();await wait('[QA_READY] clipping');await shot('04-clipping');
 await next();await wait('[QA_DONE]');
 result.done=true;result.canvas=await page.locator('canvas').evaluate(c=>({width:c.width,height:c.height}));
 console.log(JSON.stringify(result.taps,null,2));
}catch(e){result.errors.push(e.stack);process.exitCode=1;await shot('failure').catch(()=>{});}
finally{writeFileSync(out+'/result.json',JSON.stringify(result,null,2));await page.close().catch(()=>{});await context.close();await browser.close();}
