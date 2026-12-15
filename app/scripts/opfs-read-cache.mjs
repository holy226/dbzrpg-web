// 생성 실행기에 삽입한다. 외부 상태를 참조하지 않아 워커에서도 동일하게 동작한다.
export function createBlobReader(){
 const BLOCK=65536,LIMIT=8,cache=[];
 return async(blob,pos,len)=>{
  const start=Math.floor(pos/BLOCK)*BLOCK;
  // 작은 파일, 큰 요청, 블록을 가로지르는 요청은 기존 읽기를 그대로 쓴다.
  // 블록 크기 이상의 세이브도 캐시한다. 새로 연 File은 별도 객체라 이전 저장 내용과 섞이지 않는다.
  if(blob.size<BLOCK||len<=0||pos<0||!Number.isSafeInteger(pos)||len>BLOCK||pos+len>start+BLOCK)
   return new Uint8Array(await blob.slice(pos,pos+len).arrayBuffer());
  let index=cache.findIndex(e=>e.blob===blob&&e.start===start),entry;
  if(index>=0){entry=cache.splice(index,1)[0];}
  else{
   entry={blob,start,data:blob.slice(start,start+BLOCK).arrayBuffer()};
   // 실패한 Promise를 재사용하지 않고 다음 요청에서 다시 읽는다.
   entry.data=entry.data.catch(error=>{const i=cache.indexOf(entry);if(i>=0)cache.splice(i,1);throw error;});
  }
  cache.push(entry);if(cache.length>LIMIT)cache.shift();
  return new Uint8Array(await entry.data).subarray(pos-start,pos-start+len);
 };
}

export function patchOpfsReadCache(source){
 const original='let buf=await slice.arrayBuffer();let data=new Uint8Array(buf);';
 const slice='let slice=blob.slice(pos,pos+len);let nread=0;';
 if(source.split(original).length!==2||source.split(slice).length!==2)throw Error('OPFS 읽기 캐시 삽입 위치가 변경되었습니다. 실행기를 검토하세요.');
 return 'const readOPFSBlobRange=('+createBlobReader.toString()+')();\n'+source.replace(original,'let data=await readOPFSBlobRange(blob,pos,len);').replace(slice,'let nread=0;');
}
