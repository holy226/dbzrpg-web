// 전용 CDP를 이용한 phase2 시험. 암호는 환경변수로만 받는다.
import { chromium } from 'playwright-core';
import {mkdirSync,writeFileSync,appendFileSync,readdirSync}from'node:fs';
import {createInterface}from'node:readline';
const out=process.env.PHASE2_OUT??'local/feedback/phase2';mkdirSync(out,{recursive:true});
const log=out+'/browser-console.txt';writeFileSync(log,'');
const browser=await chromium.connectOverCDP(process.env.HARNESS_CDP_URL??'http://127.0.0.1:9222');
const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,acceptDownloads:true});
const page=await context.newPage();
const cdp=await context.newCDPSession(page);
async function setFile(selector,path){const {root}=await cdp.send('DOM.getDocument');const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector});await cdp.send('DOM.setFileInputFiles',{nodeId,files:[path]});}
page.on('console',m=>appendFileSync(log,`[${m.type()}] ${m.text()}\n`));page.on('pageerror',e=>appendFileSync(log,`[pageerror] ${e.stack}\n`));
await page.goto(process.env.PHASE2_URL??'http://127.0.0.1:8793/');
await page.waitForFunction(()=>document.querySelector('#offline')?.textContent==='오프라인 준비 완료',{},{timeout:120000});
await page.screenshot({path:out+'/setup.png'});
if(process.argv.includes('--zips')||process.argv.includes('--local-patch')){
 if(process.argv.includes('--zips')&&!process.env.KO_PATCH_PW){console.log('KO_PATCH_PW_MISSING');await context.close();await browser.close();process.exit(2);}
 const parent='D:/격신프리저2';const patch=readdirSync(parent).find(n=>n.includes('250605')&&n.endsWith('.zip'));
 await setFile('#original',parent+'/DragonBallZ_RPG_Ver1.072.zip');await setFile('#patch',process.argv.includes('--local-patch')?process.cwd()+'/local/feedback/phase2/kopatch-unencrypted-test.zip':parent+'/'+patch);await page.locator('#password').fill(process.argv.includes('--local-patch')?'fixture-no-encryption':process.env.KO_PATCH_PW);await page.locator('#zip-form button').click();
}else{await page.locator('summary').filter({hasText:'PC에서 만든'}).click();await setFile('#bundle',process.env.PHASE2_BUNDLE??process.cwd()+'/local/runner/aeth/aetherion.mkxpz');}
await page.locator('#start').waitFor({state:'visible',timeout:300000});await page.screenshot({path:out+'/imported.png'});console.log('IMPORTED');
await page.locator('#start').tap();await page.waitForTimeout(35000);await page.screenshot({path:out+'/title-mobile.png'});console.log('HARNESS_READY');
const commands=createInterface({input:process.stdin,terminal:false});
for await(const line of commands){if(line==='quit')break;if(!line.trim())continue;try{const c=JSON.parse(line);appendFileSync(out+'/actions.jsonl',JSON.stringify(c)+'\n');let result;
if(c.eval)result=await page.evaluate(c.eval);
if(c.keysDown)for(const key of c.keysDown)await page.keyboard.down(key);
if(c.keysUp)for(const key of c.keysUp)await page.keyboard.up(key);
if(c.repeat){for(let i=0;i<c.repeat;i++){await page.keyboard.down(c.keyRepeat??'z');await page.waitForTimeout(120);await page.keyboard.up(c.keyRepeat??'z');await page.waitForTimeout(c.interval??600);}}
if(c.gamepad){await page.evaluate(({button,down})=>{window.testButtons??=Array.from({length:16},()=>({pressed:false,value:0,touched:false}));window.testButtons[button]={pressed:down,value:down?1:0,touched:down};Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[{id:'Test standard pad',mapping:'standard',index:0,connected:true,buttons:window.testButtons,axes:[0,0,0,0]}]});},c.gamepad);}

if(c.tap)await page.locator(c.tap).tap();
if(c.key){await page.keyboard.down(c.key);await page.waitForTimeout(c.hold??120);await page.keyboard.up(c.key);}
if(c.wait)await page.waitForTimeout(c.wait);
if(c.shot)await page.screenshot({path:out+'/'+c.shot+'.png'});
if(c.offline!==undefined)await context.setOffline(c.offline);
if(c.reload)await page.reload({waitUntil:'domcontentloaded'});
if(c.file)await setFile(c.file.selector,c.file.path);
if(c.touch){const el=page.locator(c.touch);const box=await el.boundingBox();await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});await page.waitForTimeout(c.hold??150);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
if(c.backup){const pending=page.waitForEvent('download');await page.locator('#export').tap();const download=await pending;await download.saveAs(out+'/saves.zip');}
console.log('RESULT',JSON.stringify(result??true));}catch(e){console.log('ERROR',e.message);}}
commands.close();await context.close();await browser.close();
