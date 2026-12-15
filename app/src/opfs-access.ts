export interface SyncProbe {ok:boolean;reason:string}
// 생성된 WasmFS와 같은 옵션으로 검사한다. 게임 파일은 건드리지 않는다.
export async function checkSyncAccess(root:FileSystemDirectoryHandle):Promise<SyncProbe>{
  const name='.diagnostic-'+crypto.randomUUID();let handle:any;
  try{
    const file:any=await root.getFileHandle(name,{create:true});
    if(typeof file.createSyncAccessHandle!=='function')throw Error('createSyncAccessHandle 미지원');
    handle=await (file.createSyncAccessHandle.length===0?file.createSyncAccessHandle():file.createSyncAccessHandle({mode:'in-place'}));
    if(handle.write(new Uint8Array([83]),{at:0})!==1)throw Error('OPFS 쓰기 실패');
    await handle.flush();const bytes=new Uint8Array(1);if(handle.read(bytes,{at:0})!==1||bytes[0]!==83)throw Error('OPFS 읽기 실패');
    return {ok:true,reason:'워커 createSyncAccessHandle 쓰기/읽기 성공'};
  }catch(e){return {ok:false,reason:String(e)};}
  finally{try{await handle?.close();}finally{await root.removeEntry(name).catch(()=>{});}}
}
