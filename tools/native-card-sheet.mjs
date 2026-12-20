// 사용자 원본 카드 시트로 고해상도 시트를 만든다. 웹판과 같은 card-art.ts를 그대로 실행한다.
// 사용: node tools/native-card-sheet.mjs <원본.png> <결과.png>
import {createRequire,stripTypeScriptTypes} from 'node:module';
import {resolve} from 'node:path';
import {readFileSync,writeFileSync} from 'node:fs';
const {chromium}=createRequire(resolve('../rpg-web/package.json'))('playwright-core');
const [source,output]=process.argv.slice(2);
if(!source||!output||!resolve(output).startsWith(resolve('local')))throw Error('결과는 local/ 아래에만 둔다');
const files={'/card-art.js':['text/javascript',stripTypeScriptTypes(readFileSync('app/src/card-art.ts','utf8'))],
 '/source.png':['image/png',readFileSync(source)],'/font.ttf':['font/ttf',readFileSync('app/public/fonts/NotoSansKR-Regular.ttf')],
 '/kanji.otf':['font/otf',readFileSync('app/public/fonts/NotoSerifJP-Bold-cards.otf')],'/':['text/html','<!doctype html><title>card</title>']};
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio']});
try{
 const page=await browser.newPage();
 await page.route('http://card.localhost/**',route=>{
  const hit=files[new URL(route.request().url()).pathname];
  return hit?route.fulfill({contentType:hit[0],body:hit[1]}):route.fulfill({status:404,body:''});
 });
 await page.goto('http://card.localhost/');
 const data=await page.evaluate(async()=>{
  const {renderCardSheet}=await import('/card-art.js'),blob=async path=>(await fetch(path)).blob();
  const sheet=await renderCardSheet(await blob('/source.png'),await blob('/font.ttf'),await blob('/kanji.otf'));
  return new Promise(done=>{const r=new FileReader();r.onload=()=>done(r.result.split(',')[1]);r.readAsDataURL(sheet);});
 });
 writeFileSync(output,Buffer.from(data,'base64'));
 console.log(output,Buffer.from(data,'base64').length);
}finally{await browser.close();}
