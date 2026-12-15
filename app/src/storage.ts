import { safePath } from './archive';
export interface GameRecord { name:string; size:number; backend:'opfs'|'idb'; label:string }
function db():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open('dbzrpg-web-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
export async function kv<T>(key:string):Promise<T|undefined>{const d=await db();try{return await new Promise((resolve,reject)=>{const t=d.transaction('files');const r=t.objectStore('files').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}finally{d.close();}}
export async function put(key:string,value:unknown){const d=await db();try{await new Promise<void>((resolve,reject)=>{const t=d.transaction('files','readwrite');t.objectStore('files').put(value,key);t.oncomplete=()=>resolve();t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error);});}finally{d.close();}}
export async function del(key:string){const d=await db();try{await new Promise<void>((resolve,reject)=>{const t=d.transaction('files','readwrite');t.objectStore('files').delete(key);t.oncomplete=()=>resolve();t.onerror=()=>reject(t.error);});}finally{d.close();}}
export async function opfsRoot(){try{return await navigator.storage.getDirectory();}catch{return null;}}
export async function directory(root:FileSystemDirectoryHandle,path:string){let d=root;for(const p of safePath(path).split('/'))d=await d.getDirectoryHandle(p,{create:true});return d;}
export async function activeGame(){return kv<GameRecord>('active');}
// 반드시 dbzrpg-game-write 잠금 안에서 호출한다. active와 세이브는 정리 대상에서 제외한다.
export async function cleanupInterruptedGames(){
  const active=await activeGame(),root=await opfsRoot();
  const gameName=/^game-[0-9a-f-]{36}\.mkxpz$/i;
  if(root){
    for await(const [name,handle]of (root as any).entries()){
      if(handle.kind==='file'&&((gameName.test(name)&&name!==active?.name)||/^import-[0-9a-f-]{36}\.tmp$/i.test(name)))await root.removeEntry(name);
    }
  }
  const d=await db();
  try{await new Promise<void>((resolve,reject)=>{
    const t=d.transaction('files','readwrite'),s=t.objectStore('files'),request=s.openKeyCursor();
    request.onsuccess=()=>{const cursor=request.result;if(!cursor)return;const key=cursor.key;
      if(typeof key==='string'){const match=/^(game-[0-9a-f-]{36}\.mkxpz):(?:\d+|count)$/i.exec(key);if(match&&match[1]!==active?.name)s.delete(key);}
      cursor.continue();
    };
    t.oncomplete=()=>resolve();t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error);
  });}finally{d.close();}
}
export async function createGameSink(label:string){
  const root=await opfsRoot(), name='game-'+crypto.randomUUID()+'.mkxpz';let size=0,index=0,closed=false;
  const writable=root?await(await root.getFileHandle(name,{create:true})).createWritable():null;
  const record:GameRecord={name,size:0,backend:root?'opfs':'idb',label};
  return {
    async write(b:Uint8Array){if(closed)throw Error('저장이 끝났습니다.');if(writable)await writable.write(b as FileSystemWriteChunkType);else await put(name+':'+index++,new Blob([b as Uint8Array<ArrayBuffer>]));size+=b.length;},
    async commit(){if(writable)await writable.close();closed=true;record.size=size;if(!root)await put(name+':count',index);const old=await activeGame();await put('active',record);if(old)await removeGame(old).catch(()=>{});return record;},
    async abort(){if(!closed && writable)await writable.abort().catch(()=>{});closed=true;if(root)await root.removeEntry(name).catch(()=>{});else {for(let i=0;i<index;i++)await del(name+':'+i);await del(name+':count');}}
  };
}
export async function removeGame(record:GameRecord){const root=await opfsRoot();if(record.backend==='opfs'){if(root)await root.removeEntry(record.name);}else{const n=await kv<number>(record.name+':count')??0;for(let i=0;i<n;i++)await del(record.name+':'+i);await del(record.name+':count');}}
export async function gameBlob(record:GameRecord):Promise<Blob>{if(record.backend==='opfs'){const root=await opfsRoot();if(!root)throw Error('게임 저장소에 접근할 수 없습니다.');return(await root.getFileHandle(record.name)).getFile();}const n=await kv<number>(record.name+':count')??0,parts:Blob[]=[];for(let i=0;i<n;i++){const b=await kv<Blob>(record.name+':'+i);if(!b)throw Error('저장된 게임 조각이 없습니다.');parts.push(b);}return new Blob(parts);}
export function savePath(path:string){try{safePath(path);}catch{return false;}return /^saves\/mkxp-z\/(?:[\w.-]+\/)*(?:Save[^/]*\.rvdata|WebSettings\.ini|[^/]*\.(?:ini|cfg))$/i.test(path);}
export async function listSaves():Promise<Record<string,Blob>>{
  const root=await opfsRoot();if(!root)return await kv<Record<string,Blob>>('saves')??{};
  const result:Record<string,Blob>={};
  async function walk(d:FileSystemDirectoryHandle,prefix:string){for await(const [name,h]of (d as any).entries()){const p=prefix+name;if(h.kind==='directory')await walk(h,p+'/');else if(savePath(p))result[p]=await h.getFile();}}
  try{await walk(await root.getDirectoryHandle('saves'),'saves/');}catch(e){if((e as DOMException).name!=='NotFoundError')throw e;}return result;
}
export async function restoreSaves(files:Record<string,Blob>){for(const p of Object.keys(files))if(!savePath(p))throw Error('허용하지 않는 백업 경로: '+p);const root=await opfsRoot();if(!root){await put('saves',{...await listSaves(),...files});return;}
  for(const [p,b]of Object.entries(files)){const segments=p.split('/'),name=segments.pop()!,d=await directory(root,segments.join('/')),w=await(await d.getFileHandle(name,{create:true})).createWritable();try{await w.write(b);await w.close();}catch(e){await w.abort().catch(()=>{});throw e;}}
}
