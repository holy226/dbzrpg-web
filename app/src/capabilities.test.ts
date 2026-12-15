import {expect,it} from 'vitest';
import {checkSyncAccess,canMountOpfs} from './capabilities';
it('루트만 있고 동기 핸들이 실패하면 OPFS 마운트를 선택하지 않는다',async()=>{
  let removed=false;const root={getFileHandle:async()=>({createSyncAccessHandle:async()=>{throw new DOMException('잠김','NoModificationAllowedError');}}),removeEntry:async()=>{removed=true;}};
  const result=await checkSyncAccess(root as any);expect(result.ok).toBe(false);expect(result.reason).toContain('NoModificationAllowedError');expect(removed).toBe(true);expect(canMountOpfs('opfs',true,result)).toBe(false);
});
it('실행기와 같은 동기 접근 옵션으로 쓰기·읽기 후 핸들을 닫는다',async()=>{
  let closed=false,removed=false;let bytes=new Uint8Array(1);
  const root={getFileHandle:async()=>({createSyncAccessHandle:async function(options?:unknown){expect(options).toEqual({mode:'in-place'});return {write:(b:Uint8Array)=>{bytes=b.slice();return b.length;},read:(b:Uint8Array)=>{b.set(bytes);return b.length;},flush(){},close(){closed=true;}};}}),removeEntry:async()=>{removed=true;}};
  const result=await checkSyncAccess(root as any);expect(result.ok).toBe(true);expect(closed&&removed).toBe(true);expect(canMountOpfs('opfs',true,result)).toBe(true);expect(canMountOpfs('idb',true,result)).toBe(false);
});
it('비동기 flush가 거절되는 환경도 OPFS 사용 불가로 판정한다',async()=>{
  let closed=false;
  const root={getFileHandle:async()=>({createSyncAccessHandle:async()=>({write:()=>1,flush:async()=>{throw Error('flush 거절');},read:(b:Uint8Array)=>{b[0]=83;return 1;},close(){closed=true;}})}),removeEntry:async()=>{}};
  const result=await checkSyncAccess(root as any);expect(result.ok).toBe(false);expect(result.reason).toContain('flush 거절');expect(closed).toBe(true);
});
