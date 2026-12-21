// 소스 판을 페이지와 워커에 함께 주입하고 빌드 자산을 사전 캐시에 넣는다.
import { build } from 'vite';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { patchOpfsReadCache } from './opfs-read-cache.mjs';
import { patchCanvasSize } from './canvas-size.mjs';
import { patchContextLost } from './context-lost.mjs';
import { patchErrorStack, patchMailboxGuard } from './engine-guard.mjs';
import { displayVersion, gitCommitCount } from './display-version.mjs';
async function files(dir,prefix=''){
  const out=[];
  for(const entry of await readdir(dir,{withFileTypes:true})){
    const path=prefix+entry.name;
    if(entry.isDirectory())out.push(...await files(dir+'/'+entry.name,path+'/'));
    else out.push(path);
  }
  return out.sort();
}
// 결과물에 판을 주입하기 전에 입력으로 해시를 계산해 순환 의존을 피한다.
// 워커·고정 이름 자산·빌드 스크립트 변경도 반드시 새 판을 만든다.
const inputs=['index.html','package.json','package-lock.json','tsconfig.json'];
for(const dir of ['src','public','scripts','../patches'])for(const path of await files(dir))if(!/\.test\.[cm]?[jt]s$/.test(path))inputs.push(dir+'/'+path);
const digest=createHash('sha256');
for(const path of inputs.sort()){
  const content=await readFile(path);
  digest.update(path+'\0'+content.length+'\0').update(content);
}
const version=process.env.DBZRPG_BUILD_VERSION?.trim()||digest.digest('hex').slice(0,16);
const label=process.env.DBZRPG_DISPLAY_VERSION?.trim()||displayVersion(gitCommitCount());
const builtAt=Date.now();
await build({base:'./',define:{'import.meta.env.VITE_APP_BUILD_VERSION':JSON.stringify(version),'import.meta.env.VITE_APP_DISPLAY_VERSION':JSON.stringify(label),'import.meta.env.VITE_APP_BUILD_TIME':String(builtAt)},build:{target:'es2022'}});
// 읽기 전용 OPFS Blob의 작은 반복 읽기를 8블록으로 재사용한다(보존 버퍼 최대 512KiB).
// 생성 JS가 바뀌면 묵묵히 잘못 패치하지 않고 빌드를 중단한다.
const runnerPath='dist/runner/mkxp-z_libretro.js';
const runnerSource=patchErrorStack(patchMailboxGuard(patchContextLost(patchCanvasSize(patchOpfsReadCache(await readFile(runnerPath,'utf8'))))));
await writeFile(runnerPath,runnerSource);
// 구 서비스워커가 제어 중이어도 새 페이지는 자기 판의 실행기를 요청한다.
await writeFile(`dist/runner/mkxp-z_libretro.${version}.js`,runnerSource);
const list=(await files('dist')).filter(path=>path!=='sw.js');
let sw=await readFile('public/sw.js','utf8');
sw=sw.replace('/* BUILD_CACHE */',`const BUILD_FILES=${JSON.stringify(list)}; const BUILD_VERSION=${JSON.stringify(version)}; const BUILD_TIMESTAMP=${builtAt};`);
await writeFile('dist/sw.js',sw);
