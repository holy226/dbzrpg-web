import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {expect,it} from 'vitest';
import {displayVersion} from './display-version.mjs';

const source=readFileSync(new URL('./build.mjs',import.meta.url),'utf8');
async function buildFixture({swSuffix='',runner='runner',shadow='ENABLED = false',override,commits=0,label}={}){
  const data=new Map(Object.entries({'index.html':'<html></html>','package.json':'{}','package-lock.json':'{}','tsconfig.json':'{}','src/main.ts':'display(import.meta.env.VITE_APP_BUILD_VERSION)','public/sw.js':'/* BUILD_CACHE */\nself.version=BUILD_VERSION;self.files=BUILD_FILES;self.builtAt=typeof BUILD_TIMESTAMP===\'undefined\'?null:BUILD_TIMESTAMP;'+swSuffix,'public/runner/mkxp-z_libretro.js':runner,'public/runner/mkxp-z_libretro.wasm':'wasm','scripts/build.mjs':source,'../patches/text_shadow.rb':shadow}));
  let options;
  const readdir=async(dir)=>[...new Set([...data.keys()].filter(key=>key.startsWith(dir+'/')).map(key=>key.slice(dir.length+1).split('/')[0]))].map(name=>({name,isDirectory:()=>!data.has(dir+'/'+name)}));
  const readFile=async(path)=>{if(!data.has(path))throw Error('fixture file missing '+path);return data.get(path);};
  const writeFile=async(path,value)=>{data.set(path,value);};
  const build=async value=>{options=value;for(const [key,content]of [...data])if(key.startsWith('public/'))data.set('dist/'+key.slice(7),content);data.set('dist/index.html','<html>built</html>');data.set('dist/assets/main-test123.js','version='+value.define?.['import.meta.env.VITE_APP_BUILD_VERSION']);};
  const code=source.replace(/^import .*;\r?$/gm,'');
  await new (Object.getPrototypeOf(async function(){}).constructor)('build','readFile','writeFile','readdir','createHash','patchOpfsReadCache','patchCanvasSize','patchContextLost','patchMailboxGuard','patchErrorStack','displayVersion','gitCommitCount','process',code)(build,readFile,writeFile,readdir,createHash,value=>value+'-patched',value=>value+'-canvas',value=>value,value=>value,value=>value,displayVersion,()=>commits,{env:{DBZRPG_BUILD_VERSION:override,DBZRPG_DISPLAY_VERSION:label}});
  const self={};runInNewContext(data.get('dist/sw.js'),{self});return {version:self.version,builtAt:self.builtAt,files:self.files,options,data};
}
it('페이지와 서비스 워커에 같은 판을 주입하고 시험용 판을 지정할 수 있다',async()=>{
  const result=await buildFixture({override:'test-B'});expect(result.version).toBe('test-B');expect(JSON.parse(result.options.define['import.meta.env.VITE_APP_BUILD_VERSION'])).toBe('test-B');expect(result.builtAt).toBeGreaterThan(0);expect(Number(result.options.define['import.meta.env.VITE_APP_BUILD_TIME'])).toBe(result.builtAt);
});
it('서비스 워커만 변경해도 새 판이 되며 동일 입력은 동일 판을 만든다',async()=>{
  const a=await buildFixture(),same=await buildFixture(),b=await buildFixture({swSuffix:'\n// 다음 판'});expect(a.version).toBe(same.version);expect(b.version).not.toBe(a.version);
});
it('고정 이름 실행기 변경도 새 판을 만든다',async()=>{
  const a=await buildFixture(),b=await buildFixture({runner:'runner changed'});expect(b.version).not.toBe(a.version);
});
it('페이지 판별 실행기를 사전 캐시하여 구 워커의 고정 이름 캐시와 구분한다',async()=>{
  const result=await buildFixture({override:'test-B'});
  expect(result.data.get('dist/runner/mkxp-z_libretro.test-B.js')).toBe(result.data.get('dist/runner/mkxp-z_libretro.js'));
  expect(result.files).toContain('runner/mkxp-z_libretro.test-B.js');
});

it('Ruby 그림자 패치만 바뀌어도 새 판을 만든다',async()=>{
  const a=await buildFixture(),b=await buildFixture({shadow:'ENABLED = true'});expect(b.version).not.toBe(a.version);
});
it('화면 표시용 버전을 커밋 수로 주입하고 따로 지정할 수도 있다',async()=>{
  const a=await buildFixture({commits:70});expect(JSON.parse(a.options.define['import.meta.env.VITE_APP_DISPLAY_VERSION'])).toBe('v1.0.70');
  const b=await buildFixture({commits:70,label:'v9.9.9'});expect(JSON.parse(b.options.define['import.meta.env.VITE_APP_DISPLAY_VERSION'])).toBe('v9.9.9');
  expect(a.version).toBe(b.version);
});
