export const TITLE_RETURN_KEY='dbzrpg-title-return';
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export function confirmTitleReturn(confirm:(text:string)=>boolean,run:()=>void):boolean{
  if(!confirm('저장하지 않은 진행은 사라집니다. 타이틀로 돌아갈까요?'))return false;
  run();return true;
}
// 게임 안에서 강제로 초기화하지 않는다. 표식을 남기고 페이지를 새로 열어 자동 시작한다.
export async function requestTitleReturn(store:Pick<Store,'setItem'>,flush:()=>Promise<unknown>,reload:()=>void,timeoutMs=3000){
  store.setItem(TITLE_RETURN_KEY,'1');
  await Promise.race([flush().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,timeoutMs))]);
  reload();
}
export function takeTitleReturn(store:Pick<Store,'getItem'|'removeItem'>){
  const pending=store.getItem(TITLE_RETURN_KEY)==='1';store.removeItem(TITLE_RETURN_KEY);return pending;
}
// 게임 시작 전에만 호출한다. Ruby가 남긴 준비 표식이 있는 폴더에 건너뛰기 표식을 쓴다.
export async function markSkipOpening(root:FileSystemDirectoryHandle):Promise<boolean>{
  let done=false;
  async function walk(dir:FileSystemDirectoryHandle){
    const children:FileSystemDirectoryHandle[]=[];let ready=false;
    for await(const [name,handle] of (dir as any).entries()){if(handle.kind==='directory')children.push(handle);else if(name==='.web-title-ready')ready=true;}
    if(ready){const w=await(await dir.getFileHandle('.web-title-skip',{create:true})).createWritable();await w.write(new Uint8Array([1]));await w.close();done=true;}
    for(const child of children)await walk(child);
  }
  try{await walk(await root.getDirectoryHandle('saves'));}catch(e){if((e as DOMException).name!=='NotFoundError')throw e;}
  return done;
}
