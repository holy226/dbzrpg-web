// 전용 context에서 실제 사용자 번들을 이전하고 기존 시험 세이브로 장면을 캡처한다.
import {createRequire} from 'node:module';
import {writeFileSync,mkdirSync,readFileSync,appendFileSync} from 'node:fs';
import {createInterface} from 'node:readline';
const {chromium}=createRequire(process.env.HIRES_PACKAGE??'D:/격신프리저2/rpg-web/package.json')('playwright-core');
const own=process.env.HIRES_OWN_BROWSER==='1';
const browser=own?null:await chromium.connectOverCDP('http://127.0.0.1:9222');
const context=own?await chromium.launchPersistentContext('local/chrome-hires-images',{
 executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,
 viewport:{width:800,height:800},hasTouch:true,acceptDownloads:true,
 args:['--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'],
}):await browser.newContext({viewport:{width:800,height:800},hasTouch:true,acceptDownloads:true});
const out='local/feedback/lane-hires-images/game';mkdirSync(out,{recursive:true});
let page=await context.newPage();
const input=createInterface({input:process.stdin,terminal:false});
try{
 const url='http://127.0.0.1:8815/dbzrpg/';
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelector('#offline')?.textContent==='오프라인 준비 완료',null,{timeout:120000});
 await page.locator('summary').filter({hasText:'PC에서 만든'}).click();
 const cdp=await context.newCDPSession(page),{root}=await cdp.send('DOM.getDocument');
 const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'#bundle'});
 await cdp.send('DOM.setFileInputFiles',{nodeId,files:[process.env.HIRES_BUNDLE??'D:/격신프리저2/rpg-web/local/runner/aeth/aetherion.mkxpz']});
 await page.locator('#start').waitFor({state:'visible',timeout:300000});
 console.log('IMPORTED');
 const saves=JSON.parse(readFileSync('local/feedback/lane-hires-images/saves.json','utf8'));
 await page.evaluate(async files=>{
  const root=await navigator.storage.getDirectory();
  for(const [path,data]of Object.entries(files)){
   const pieces=path.split('/');let dir=root;for(const p of pieces.slice(0,-1))dir=await dir.getDirectoryHandle(p,{create:true});
   const f=await dir.getFileHandle(pieces.at(-1),{create:true}),w=await f.createWritable();
   await w.write(Uint8Array.from(atob(data),c=>c.charCodeAt(0)));await w.close();
  }
 },saves);
 await page.locator('#start').tap();
 async function press(control,hold=220){
  const box=await page.locator('[data-control='+control+']').boundingBox();
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
  await page.waitForTimeout(hold);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 }
 async function evidence(name){
  await page.screenshot({path:out+'/'+name+'.png'});
  writeFileSync(out+'/runner-log.txt',await page.locator('#diagnostic-log').inputValue());
 }
 await page.waitForTimeout(25000);await press('confirm');await page.waitForTimeout(3000);await evidence('title');console.log('READY');
 for await(const line of input){
  if(line==='quit')break;if(!line.trim())continue;const action=JSON.parse(line);appendFileSync(out+'/actions.jsonl',line+'\n');
  try{
   if(action.press)await press(action.press,action.hold??220);
   if(action.wait)await page.waitForTimeout(action.wait);
   if(action.shot)await evidence(action.shot);
   if(action.eval)console.log('VALUE',JSON.stringify(await page.evaluate(action.eval)));
   console.log('DONE');
  }catch(error){console.log('ERROR',String(error));}
 }
}finally{input.close();await context.close();await browser?.close();}
