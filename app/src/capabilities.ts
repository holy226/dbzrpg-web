import {diagnostics} from './diagnostics';
import {type SyncProbe} from './opfs-access';
export {checkSyncAccess} from './opfs-access';
export function canMountOpfs(backend:string,root:boolean,probe:SyncProbe){return backend==='opfs'&&root&&probe.ok;}
// 검사는 한 번만 실행하고 시작 화면과 실행기에서 같은 결과를 사용한다.
let probe:Promise<SyncProbe>|undefined;
export function probeSyncAccess(){return probe??=new Promise<SyncProbe>(resolve=>{
  let worker:Worker|undefined;let timer:ReturnType<typeof setTimeout>;
  const finish=(result:SyncProbe)=>{clearTimeout(timer);worker?.terminate();diagnostics.log('OPFS',result);resolve(result);};
  timer=setTimeout(()=>finish({ok:false,reason:'OPFS 워커 검사 5초 시간 초과'}),5000);
  try{worker=new Worker(new URL('./opfs-probe.worker.ts',import.meta.url),{type:'module'});worker.onmessage=e=>finish(e.data);worker.onerror=e=>{e.preventDefault();finish({ok:false,reason:`OPFS 워커 오류: ${e.message||e.type} ${e.filename||''}:${e.lineno||''}`});};}
  catch(e){finish({ok:false,reason:String(e)});}
});}
export async function recordEnvironment(){
  diagnostics.log('환경',{userAgent:navigator.userAgent,crossOriginIsolated:globalThis.crossOriginIsolated,SharedArrayBuffer:typeof SharedArrayBuffer,hardwareConcurrency:navigator.hardwareConcurrency,deviceMemory:(navigator as Navigator&{deviceMemory?:number}).deviceMemory??'미제공',secureContext:isSecureContext,getDirectory:typeof navigator.storage?.getDirectory,createSyncAccessHandle:'전용 워커에서 검사'});
  try{const gl=document.createElement('canvas').getContext('webgl2');diagnostics.log('WebGL2',{supported:!!gl,MAX_TEXTURE_SIZE:gl?.getParameter(gl.MAX_TEXTURE_SIZE)??null});gl?.getExtension('WEBGL_lose_context')?.loseContext();}catch(e){diagnostics.log('WebGL2 검사 실패',e);}
  try{diagnostics.log('storage.estimate',await navigator.storage.estimate());}catch(e){diagnostics.log('storage.estimate 실패',e);}
  await probeSyncAccess();
}
