// coi-serviceworker(MIT)의 응답 헤더 방식을 앱 오프라인 캐시와 합쳤다.
/* BUILD_CACHE */
const FILES=typeof BUILD_FILES==='undefined'?['./','index.html','manifest.webmanifest','icon.svg','runner/mkxp-z_libretro.js','runner/mkxp-z_libretro.wasm','fonts/Galmuri11.ttf','licenses/OFL-Galmuri.txt']:BUILD_FILES;
const CACHE='dbzrpg-shell-'+(typeof BUILD_VERSION==='undefined'?'dev':BUILD_VERSION);
const scope=new URL(self.registration.scope);
function isolated(response){if(response.status===0)return response;const headers=new Headers(response.headers);headers.set('Cross-Origin-Embedder-Policy','require-corp');headers.set('Cross-Origin-Opener-Policy','same-origin');headers.set('Cross-Origin-Resource-Policy','same-origin');return new Response(response.body,{status:response.status,statusText:response.statusText,headers});}
self.addEventListener('install',e=>{e.waitUntil((async()=>{const cache=await caches.open(CACHE);for(const f of FILES){const url=new URL(f,scope);const r=await fetch(url,{cache:'reload'});if(!r.ok)throw Error('앱 캐시 실패: '+f);await cache.put(url,isolated(r));}const index=await cache.match(new URL('index.html',scope));if(index)await cache.put(scope,index);})());});
self.addEventListener('activate',e=>e.waitUntil((async()=>{await self.clients.claim();for(const key of await caches.keys())if(key.startsWith('dbzrpg-shell-')&&key!==CACHE)await caches.delete(key);})()));
self.addEventListener('message',e=>{if(e.data?.type==='CACHE_APP')e.waitUntil((async()=>{try{const cache=await caches.open(CACHE);for(const f of FILES)if(!await cache.match(new URL(f,scope)))throw Error('앱 캐시 누락: '+f);e.ports[0]?.postMessage({ok:true});}catch(error){e.ports[0]?.postMessage({ok:false,error:String(error)});}})());});
self.addEventListener('fetch',e=>{const r=e.request,url=new URL(r.url);if(r.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;if(r.cache==='only-if-cached'&&r.mode!=='same-origin')return;
  e.respondWith((async()=>{const cache=await caches.open(CACHE);const cached=await cache.match(r,{ignoreSearch:false});if(cached)return isolated(cached);try{return isolated(await fetch(r));}catch(error){if(r.mode==='navigate'){const index=await cache.match(new URL('index.html',scope));if(index)return isolated(index);}throw error;}})());
});
