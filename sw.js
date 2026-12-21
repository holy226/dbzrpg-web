// coi-serviceworker(MIT)의 응답 헤더 방식을 앱 오프라인 캐시와 합쳤다.
const BUILD_FILES=["assets/import.worker-DuR-vfmS.js","assets/index-D3w25xEM.js","assets/index-FkQPJ4xH.css","assets/opfs-probe.worker-FcG77c3v.js","fonts/Galmuri11.ttf","fonts/NotoSansKR-Regular.ttf","fonts/NotoSerifJP-Bold-cards.otf","icon-180.png","icon-192.png","icon-512.png","icon.svg","index.html","licenses/GPL-2-mkxp-z.txt","licenses/MIT-Nostalgist.txt","licenses/MIT-coi-serviceworker.txt","licenses/MIT-fflate.txt","licenses/NOTICE.txt","licenses/OFL-Galmuri.txt","licenses/OFL-NotoSansKR.txt","licenses/OFL-NotoSerifJP.txt","licenses/Unlicense-demo-site.txt","manifest.webmanifest","runner/mkxp-z_libretro.cababf37f2fec849.js","runner/mkxp-z_libretro.js","runner/mkxp-z_libretro.wasm"]; const BUILD_VERSION="cababf37f2fec849"; const BUILD_TIMESTAMP=1797840993485;
const FILES=typeof BUILD_FILES==='undefined'?['./','index.html','manifest.webmanifest','icon.svg','runner/mkxp-z_libretro.js','runner/mkxp-z_libretro.wasm','fonts/NotoSansKR-Regular.ttf','licenses/OFL-NotoSansKR.txt','fonts/NotoSerifJP-Bold-cards.otf','licenses/OFL-NotoSerifJP.txt']:BUILD_FILES;
const VERSION=typeof BUILD_VERSION==='undefined'?'dev':BUILD_VERSION;
const BUILT_AT=typeof BUILD_TIMESTAMP==='undefined'?0:BUILD_TIMESTAMP;
const CACHE='dbzrpg-shell-'+VERSION+'-'+BUILT_AT;
const scope=new URL(self.registration.scope);
// 조회에서는 캐시를 생성하지 않는다. 교체된 워커의 늦은 요청이 구 캐시를 되살리지 않게 한다.
const currentCache={match:(request,options={})=>caches.match(request,{...options,cacheName:CACHE})};
function isolated(response){if(response.status===0)return response;const headers=new Headers(response.headers);headers.set('Cross-Origin-Embedder-Policy','require-corp');headers.set('Cross-Origin-Opener-Policy','same-origin');headers.set('Cross-Origin-Resource-Policy','same-origin');return new Response(response.body,{status:response.status,statusText:response.statusText,headers});}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  // 고정 이름의 실행기·글꼴도 새 판 설치마다 HTTP 캐시를 우회해 받는다.
  for(const file of FILES){
    const url=new URL(file,scope),response=await fetch(url,{cache:'reload'});
    if(!response.ok)throw Error('앱 캐시 실패: '+file);
    await cache.put(url,isolated(response));
  }
  const index=await cache.match(new URL('index.html',scope));
  if(index)await cache.put(scope,index);
  await self.skipWaiting();
})()));

self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  for(const key of await caches.keys()){
    if(!key.startsWith('dbzrpg-shell-')||key===CACHE)continue;
    const previous=await caches.open(key);
    // 열린 구 앱은 새 판을 적용하기 전에도 지연 Worker/해시 자산을 요청할 수 있다.
    // 새 판 파일을 덮어쓰지 않고 해당 URL만 이관한 뒤 이전 캐시를 지운다.
    for(const request of await previous.keys()){
      const url=new URL(request.url);
      if(url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))continue;
      const path=url.pathname.slice(scope.pathname.length);
      if(path==='sw.js'||(!path.startsWith('assets/')&&!/\.(?:m?js|css)$/.test(path)))continue;
      if(!await cache.match(request)){
        const response=await previous.match(request);
        if(response)await cache.put(request,response);
      }
    }
    await caches.delete(key);
  }
  await self.clients.claim();
})()));

self.addEventListener('message',event=>{
  if(event.data?.type==='GET_VERSION')event.ports[0]?.postMessage({version:VERSION,builtAt:BUILT_AT});
  if(event.data?.type==='CACHE_APP')event.waitUntil((async()=>{
    try{
      for(const file of FILES)if(!await currentCache.match(new URL(file,scope)))throw Error('앱 캐시 누락: '+file);
      event.ports[0]?.postMessage({ok:true});
    }catch(error){event.ports[0]?.postMessage({ok:false,error:String(error)});}
  })());
});

async function navigation(request,cache){
  const controller=new AbortController();let timer;
  try{
    const response=await Promise.race([
      fetch(request,{cache:'no-store',signal:controller.signal}),
      new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('탐색 시간 초과'));},3000);}),
    ]);
    if(!response.ok)throw Error('탐색 응답 실패: '+response.status);
    // 새 HTML을 구 판 캐시에 쓰면 HTML과 오프라인 자산의 판이 달라진다.
    // 오프라인 HTML은 새 워커의 전체 설치가 끝났을 때만 바뀐다.
    return isolated(response);
  }catch(error){
    const index=await cache.match(new URL('index.html',scope));
    if(index)return isolated(index);
    throw error;
  }finally{clearTimeout(timer);}
}

self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  if(request.cache==='only-if-cached'&&request.mode!=='same-origin')return;
  event.respondWith((async()=>{
    const cache=currentCache;
    if(request.mode==='navigate'||url.pathname===scope.pathname||url.pathname===new URL('index.html',scope).pathname)return navigation(request,cache);
    if(url.pathname===new URL('sw.js',scope).pathname)return isolated(await fetch(request,{cache:'no-store'}));
    const cached=await cache.match(request,{ignoreSearch:false});
    if(cached)return isolated(cached);
    return isolated(await fetch(request));
  })());
});
