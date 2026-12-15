import {expect,it} from 'vitest';
import {createBlobReader,patchOpfsReadCache} from './opfs-read-cache.mjs';
import {readFileSync} from 'node:fs';

function fixture(size=1024*1024){
 const bytes=Uint8Array.from({length:size},(_,i)=>i%251),blob=new Blob([bytes]);let reads=0;
 const slice=blob.slice.bind(blob);blob.slice=(...args)=>{reads++;return slice(...args);};
 return {blob,bytes,reads:()=>reads};
}
it('작은 반복 읽기는 원본 바이트를 유지하며 같은 블록을 한 번만 읽는다',async()=>{
 const f=fixture(),read=createBlobReader();
 expect([...await read(f.blob,7,30)]).toEqual([...f.bytes.slice(7,37)]);
 expect([...await read(f.blob,40,50)]).toEqual([...f.bytes.slice(40,90)]);
 expect(f.reads()).toBe(1);
});
it('64KiB 이상 작은 세이브 스냅샷도 블록을 재사용한다',async()=>{
 const f=fixture(3*65536),read=createBlobReader();
 for(let pos=0;pos<f.bytes.length;pos+=4096)
  expect([...await read(f.blob,pos,16)]).toEqual([...f.bytes.slice(pos,pos+16)]);
 expect(f.reads()).toBe(3);
});
it('작은 세이브의 마지막 블록은 EOF를 지키고 다시 연 스냅샷과 구분한다',async()=>{
 const f=fixture(167212),read=createBlobReader();
 expect([...await read(f.blob,f.bytes.length-8,30)]).toEqual([...f.bytes.slice(-8)]);
 expect((await read(f.blob,f.bytes.length,4)).length).toBe(0);
 expect(f.reads()).toBe(1);
 const reopened=new Blob([new Uint8Array(f.bytes.length).fill(99)]);
 expect([...await read(reopened,f.bytes.length-8,30)]).toEqual(Array(8).fill(99));
});
it('블록 경계·큰 읽기·EOF·빈 읽기는 원래 slice와 같다',async()=>{
 const f=fixture(),read=createBlobReader();
 for(const [pos,len]of [[65530,20],[123,100000],[f.bytes.length-8,30],[f.bytes.length,20],[0,0]])
  expect([...await read(f.blob,pos,len)]).toEqual([...f.bytes.slice(pos,pos+len)]);
});
it('8블록으로 제한하고 다른 Blob과 내용을 섞지 않는다',async()=>{
 const f=fixture(),read=createBlobReader();
 for(let i=0;i<9;i++)await read(f.blob,i*65536,4);
 await read(f.blob,0,4);expect(f.reads()).toBe(10);
 expect([...await read(new Blob([new Uint8Array(1024*1024).fill(99)]),0,4)]).toEqual([99,99,99,99]);
});
it('동시 읽기를 공유하고 실패한 읽기는 다시 시도할 수 있다',async()=>{
 const f=fixture(),read=createBlobReader();
 await Promise.all([read(f.blob,0,4),read(f.blob,8,4)]);expect(f.reads()).toBe(1);
 const slice=f.blob.slice.bind(f.blob);let fail=true;
 f.blob.slice=(...args)=>{if(fail){fail=false;return {arrayBuffer:async()=>{throw Error('읽기 실패');}};}return slice(...args);};
 await expect(read(f.blob,65536,4)).rejects.toThrow('읽기 실패');
 expect([...await read(f.blob,65536,4)]).toEqual([...f.bytes.slice(65536,65540)]);
});
it('제공 실행기의 실제 OPFS 함수가 EOF와 오류 코드를 보존한다',async()=>{
 const source=readFileSync(new URL('../public/runner/mkxp-z_libretro.js',import.meta.url),'utf8'),patched=patchOpfsReadCache(source);
 const start=patched.indexOf('async function __wasmfs_opfs_read_blob('),end=patched.indexOf('async function __wasmfs_opfs_remove_child(',start);
 const prefix=patched.slice(0,patched.indexOf('// To work around'));
 const heap=new Uint8Array(1024),ints=new Int32Array(heap.buffer),f=fixture();let finished=0;
 const fn=Function('bigintToI53Checked','wasmfsOPFSBlobs','GROWABLE_HEAP_U8','GROWABLE_HEAP_I32','wasmfsOPFSProxyFinish',prefix+patched.slice(start,end)+';return __wasmfs_opfs_read_blob;')(Number,{get:()=>f.blob},()=>heap,()=>ints,()=>finished++);
 await fn(1,0,32,8,BigInt(f.bytes.length-3),0);expect(ints[0]).toBe(3);expect([...heap.slice(32,35)]).toEqual([...f.bytes.slice(-3)]);expect(finished).toBe(1);expect(f.reads()).toBe(1);
 f.blob.slice=()=>({arrayBuffer:async()=>{throw new RangeError('실패');}});
 await fn(1,0,32,100000,0n,0);expect(ints[0]).toBe(-21);expect(finished).toBe(2);
});
it('생성 JS 구조 변경이나 중복 패치는 빌드에서 거부한다',()=>{
 const source=readFileSync(new URL('../public/runner/mkxp-z_libretro.js',import.meta.url),'utf8');
 expect(()=>patchOpfsReadCache('변경된 실행기')).toThrow('삽입 위치');
 expect(()=>patchOpfsReadCache(patchOpfsReadCache(source))).toThrow('삽입 위치');
});
