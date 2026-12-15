import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {afterEach,expect,it,vi} from 'vitest';

const source=readFileSync(new URL('../public/sw.js',import.meta.url),'utf8');
const root='https://example.test/dbzrpg/';
const href=value=>new URL(typeof value==='string'?value:value.url??value.href,root).href;
function storage(){
  const stores=new Map();
  return {stores,async keys(){return [...stores.keys()];},async delete(name){return stores.delete(name);},async match(key,options){return stores.get(options.cacheName)?.get(href(key))?.clone();},async open(name){
    if(!stores.has(name))stores.set(name,new Map());const values=stores.get(name);
    return {async keys(){return [...values.keys()].map(url=>new Request(url));},async match(key){return values.get(href(key))?.clone();},async put(key,response){values.set(href(key),response.clone());}};
  }};
}
function worker({version='A',files=['index.html','assets/app-aaa111.js','runner/core.js'],cacheStorage=storage(),network=async request=>new Response('network '+href(request))}={}){
  const events={},state={skipped:false,claimed:false},fetch=vi.fn(network);
  const self={registration:{scope:root},clients:{async claim(){state.claimed=true;}},async skipWaiting(){state.skipped=true;},addEventListener(type,listener){events[type]=listener;}};
  runInNewContext(source.replace('/* BUILD_CACHE */',`const BUILD_FILES=${JSON.stringify(files)};const BUILD_VERSION=${JSON.stringify(version)};`),{self,caches:cacheStorage,fetch,URL,Headers,Response,Request,AbortController,setTimeout,clearTimeout});
  async function event(type,extra={}){const promises=[];events[type]({...extra,waitUntil(value){promises.push(value);}});await Promise.all(promises);}
  return {state,fetch,caches:cacheStorage,event,async request(path='index.html',navigate=false){let result;events.fetch({request:{url:href(path),method:'GET',mode:navigate?'navigate':'same-origin',cache:'default'},respondWith(value){result=value;}});return await result;}};
}
afterEach(()=>vi.useRealTimers());

it('전체 설치가 끝나면 대기 없이 활성화를 요청한다',async()=>{
  const w=worker();await w.event('install');expect(w.state.skipped).toBe(true);
  const cache=await w.caches.open('dbzrpg-shell-A-0');expect(await (await cache.match(root)).text()).toContain('index.html');
});
it('설치 실패 시 기존 캐시를 보존하고 활성화를 요청하지 않는다',async()=>{
  const caches=storage(),old=await caches.open('dbzrpg-shell-old');await old.put(root,new Response('old'));
  const w=worker({cacheStorage:caches,network:async()=>new Response('unavailable',{status:503})});
  await expect(w.event('install')).rejects.toThrow();expect(w.state.skipped).toBe(false);expect(await(await old.match(root)).text()).toBe('old');
});
it('탐색은 최신 네트워크 HTML을 반환하되 기존 오프라인 HTML을 덮어쓰지 않는다',async()=>{
  let text='A';const w=worker({network:async()=>new Response(text)});await w.event('install');text='B';
  const result=await w.request('index.html',true);expect(await result.text()).toBe('B');expect(result.headers.get('Cross-Origin-Opener-Policy')).toBe('same-origin');
  w.fetch.mockRejectedValue(new TypeError('offline'));expect(await(await w.request('./?offline=1',true)).text()).toBe('A');
});
it('HTTP 오류 탐색은 설치된 HTML로 대체한다',async()=>{
  const w=worker({network:async()=>new Response('A')});await w.event('install');w.fetch.mockResolvedValue(new Response('bad',{status:503}));
  expect(await(await w.request('./',true)).text()).toBe('A');
});
it('3초가 지난 느린 탐색은 캐시를 반환하고 늦은 응답도 캐시를 덮어쓰지 않는다',async()=>{
  const w=worker({network:async()=>new Response('A')});await w.event('install');vi.useFakeTimers();let resolve;
  w.fetch.mockImplementation(()=>new Promise(done=>{resolve=done;}));let settled=false;
  const pending=w.request('./',true).then(value=>{settled=true;return value;});await vi.advanceTimersByTimeAsync(2999);expect(settled).toBe(false);
  await vi.advanceTimersByTimeAsync(1);expect(await(await pending).text()).toBe('A');resolve(new Response('B'));await Promise.resolve();
  const cache=await w.caches.open('dbzrpg-shell-A-0');expect(await(await cache.match(root)).text()).toBe('A');
});
it('해시 자산은 네트워크 없이 현재 캐시에서 반환한다',async()=>{
  const w=worker();await w.event('install');w.fetch.mockRejectedValue(new Error('network must not run'));
  expect(await(await w.request('assets/app-aaa111.js')).text()).toContain('app-aaa111.js');
});
it('새 판 설치는 고정 파일을 다시 받고 구 Worker를 이관한 뒤 구 캐시를 정리한다',async()=>{
  const caches=storage(),old=worker({cacheStorage:caches,files:['index.html','assets/old-worker-aaa111.js','runner/core.js'],network:async()=>new Response('A')});await old.event('install');
  const fresh=worker({version:'B',cacheStorage:caches,files:['index.html','assets/new-worker-bbb222.js','runner/core.js'],network:async()=>new Response('B')});await fresh.event('install');await fresh.event('activate');
  fresh.fetch.mockRejectedValue(new Error('offline'));expect(fresh.state.claimed).toBe(true);expect(await caches.keys()).toEqual(['dbzrpg-shell-B-0']);
  expect(await(await fresh.request('runner/core.js')).text()).toBe('B');expect(await(await fresh.request('assets/old-worker-aaa111.js')).text()).toBe('A');
  expect(await(await fresh.request('./',true)).text()).toBe('B');
});
it('GET_VERSION은 메시지 포트에 현재 빌드 판을 응답한다',async()=>{
  const messages=[],w=worker({version:'B'});await w.event('message',{data:{type:'GET_VERSION'},ports:[{postMessage(value){messages.push(value);}}]});expect(messages).toEqual([{version:'B',builtAt:0}]);
});

it('교체된 구 워커의 늦은 요청과 준비 확인은 삭제한 구 캐시를 되살리지 않는다',async()=>{
  const caches=storage(),old=worker({cacheStorage:caches});await old.event('install');
  const fresh=worker({version:'B',cacheStorage:caches});await fresh.event('install');await fresh.event('activate');
  await old.request('assets/app-aaa111.js');
  await old.event('message',{data:{type:'CACHE_APP'},ports:[{postMessage(){}}]});
  expect(await caches.keys()).toEqual(['dbzrpg-shell-B-0']);
});
