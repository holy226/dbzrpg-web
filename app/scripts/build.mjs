// Vite 빌드 뒤 해시가 붙은 앱 파일까지 서비스워커 사전 캐시에 넣는다.
import { build } from 'vite';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { patchOpfsReadCache } from './opfs-read-cache.mjs';
await build({base:'./',build:{target:'es2022'}});
// 읽기 전용 OPFS Blob의 작은 반복 읽기를 8블록으로 재사용한다(보존 버퍼 최대 512KiB).
// 생성 JS가 바뀌면 묵묵히 잘못 패치하지 않고 빌드를 중단한다.
const runnerPath='dist/runner/mkxp-z_libretro.js';
await writeFile(runnerPath,patchOpfsReadCache(await readFile(runnerPath,'utf8')));
async function files(dir,prefix=''){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=prefix+e.name;if(e.isDirectory())out.push(...await files(dir+'/'+e.name,p+'/'));else if(p!=='sw.js')out.push(p);}return out;}
const list=await files('dist');const digest=createHash('sha256');for(const p of list)digest.update(await readFile('dist/'+p));
let sw=await readFile('public/sw.js','utf8');sw=sw.replace('/* BUILD_CACHE */',`const BUILD_FILES=${JSON.stringify(list)}; const BUILD_VERSION=${JSON.stringify(digest.digest('hex').slice(0,16))};`);await writeFile('dist/sw.js',sw);
