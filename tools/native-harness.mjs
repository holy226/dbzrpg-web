// 합본 ZIP을 PC의 mkxp-z 코어(WASM)에서 실행해 화면과 로그를 남긴다. 게임 자료는 local 밖으로 나가지 않는다.
// 사용: node tools/native-harness.mjs <이름> <단계.json> [--probe 파일.rb] [--before 파일.rb]
//   단계: {"wait":ms} {"key":"z","hold":ms} {"shot":"이름"} {"click":1} {"eval":"식"} {"until":"로그 문구","max":ms} {"press":"z","until":"로그 문구","every":ms} {"repeat":n,"steps":[...]}
//   환경 변수 ENGINE=폴더: 그 폴더의 mkxp-z_libretro.js/.wasm으로 바꿔 실행한다(엔진 비교용).
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import {createReadStream,existsSync,mkdirSync,readFileSync,statSync,writeFileSync} from 'node:fs';
import {extname,join,resolve} from 'node:path';
const {chromium}=createRequire(resolve('../rpg-web/package.json'))('playwright-core');
const [name='run',stepFile,...options]=process.argv.slice(2);
const out=resolve('local/native/runs',name),runner=resolve('../rpg-web/local/runner/aeth'),bundle=resolve('local/native/test',name+'.mkxpz');
const engine=process.env.ENGINE?resolve(process.env.ENGINE):'';
mkdirSync(out,{recursive:true});mkdirSync(resolve('local/native/test'),{recursive:true});
execFileSync('python',['tools/native_test_bundle.py','local/native/DBZ-RPG-KR.zip',bundle,...options],{stdio:'inherit'});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm'};
const server=createServer((request,response)=>{
 const path=decodeURIComponent(new URL(request.url,'http://x').pathname),own=engine&&/mkxp-z_libretro\.(js|wasm)$/.test(path)?join(engine,path.split('/').pop()):'',file=own||(path.endsWith('.mkxpz')?bundle:join(runner,path==='/'?'index.html':path));
 if(!own&&!resolve(file).startsWith(runner)&&file!==bundle||!existsSync(file)||statSync(file).isDirectory()){response.writeHead(404).end();return;}
 const size=statSync(file).size,headers={'Content-Type':types[extname(file)]??'application/octet-stream','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp','Accept-Ranges':'bytes'};
 const range=/bytes=(\d+)-(\d*)/.exec(request.headers.range??'');
 if(range){const start=+range[1],end=range[2]?+range[2]:size-1;response.writeHead(206,{...headers,'Content-Range':`bytes ${start}-${end}/${size}`,'Content-Length':end-start+1});createReadStream(file,{start,end}).pipe(response);}
 else{response.writeHead(200,{...headers,'Content-Length':size});if(request.method==='HEAD')response.end();else createReadStream(file).pipe(response);}
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const origin='http://127.0.0.1:'+server.address().port+'/',lines=[];
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,
 args:['--mute-audio','--autoplay-policy=no-user-gesture-required','--use-angle=d3d11','--enable-gpu']});
const result={name,errors:[],missed:[]},t0=Date.now();
try{
 const page=await(await browser.newContext({viewport:{width:1280,height:960}})).newPage();
 page.on('console',m=>lines.push(`[${Date.now()-t0}] ${m.text()}`));
 page.on('pageerror',e=>{result.errors.push(e.message);lines.push(`[pageerror ${Date.now()-t0}] `+(e.stack??e.message));});
 await page.addInitScript(()=>{const M=WebAssembly.Memory;globalThis.__mems=[];const W=function(d){const m=new M(d);globalThis.__mems.push(m);return m;};W.prototype=M.prototype;WebAssembly.Memory=W;});
 await page.goto(origin);await page.waitForTimeout(2500);await page.mouse.click(640,480);
 let peak=0;const watch=setInterval(async()=>{const now=await page.evaluate(()=>Math.max(0,...(globalThis.__mems??[]).map(m=>m.buffer.byteLength))/1048576).catch(()=>0);if(now>peak){peak=now;lines.push(`[mem ${Date.now()-t0}] ${now}MiB`);}},500);watch.unref();
 const run=async list=>{for(const s of list){
  if(s.repeat){for(let i=0;i<s.repeat;i++)await run(s.steps);continue;}
  // press: 로그에 문구가 나올 때까지 키를 되풀이해 누른다.
  if(s.press){const from=Date.now();while(!lines.some(l=>l.includes(s.until))&&Date.now()-from<(s.max??30000)){await page.keyboard.down(s.press);await page.waitForTimeout(120);await page.keyboard.up(s.press);await page.waitForTimeout(s.every??900);}}
  if(s.until){const from=Date.now();while(!lines.some(l=>l.includes(s.until))&&Date.now()-from<(s.max??120000))await page.waitForTimeout(250);if(!lines.some(l=>l.includes(s.until)))result.missed.push(s.until);}
  // sweep: 준비 문구 뒤의 이름으로 화면을 찍고 키를 눌러 다음 화면으로 넘어간다. done 문구가 나오면 끝낸다.
  if(s.sweep){const from=Date.now(),seen=new Set();while(Date.now()-from<(s.max??90000)){
   const line=lines.find((l,i)=>l.includes(s.sweep)&&!seen.has(i)&&seen.add(i));
   if(line){await page.waitForTimeout(120);await page.screenshot({path:join(out,line.split(s.sweep)[1].trim()+'.png')});await page.keyboard.down(s.sweepKey??'z');await page.waitForTimeout(100);await page.keyboard.up(s.sweepKey??'z');}
   else if(lines.some(l=>l.includes(s.done)))break;else await page.waitForTimeout(60);}
   if(!lines.some(l=>l.includes(s.done)))result.missed.push(s.done);}
  if(s.wait)await page.waitForTimeout(s.wait);
  if(s.key){await page.keyboard.down(s.key);await page.waitForTimeout(s.hold??110);await page.keyboard.up(s.key);}
  if(s.eval)lines.push(`[eval ${Date.now()-t0}] `+JSON.stringify(await page.evaluate(s.eval)));
  if(s.click)await page.mouse.click(640,480);
  if(s.shot)await page.screenshot({path:join(out,s.shot+'.png')});
 }};
 await run(JSON.parse(readFileSync(stepFile,'utf8')));clearInterval(watch);
}catch(error){result.errors.push(error.stack);}
finally{
 result.engine=engine||'기본';result.wasmMiB=await browser.contexts()[0]?.pages()[0]?.evaluate(()=>Math.max(0,...(globalThis.__mems??[]).map(m=>m.buffer.byteLength))/1048576).catch(()=>null);
 writeFileSync(join(out,'console.txt'),lines.join('\n'));
 result.seconds=Math.round((Date.now()-t0)/1000);
 writeFileSync(join(out,'result.json'),JSON.stringify(result,null,1));
 console.log(JSON.stringify(result));
 await browser.close();server.close();server.closeAllConnections();
}
