function once(source,original,next,label){
 if(source.split(original).length!==2)throw Error(label+' 삽입 위치가 변경되었습니다. 실행기를 검토하세요.');
 return source.replace(original,()=>next);
}
// 지난 대기의 알림이 끝난 스레드에서 처리되면 메모리 밖을 읽어 엔진이 죽는다(PC에서 시작 때 발생). 가장 최근 대기만 받는다.
// Emscripten PR 28698과 같은 방식이다.
export function patchMailboxGuard(source){
 return once(source,'wait.value.then(checkMailbox);','var generation=globalThis.webMailboxGeneration=(globalThis.webMailboxGeneration||0)+1;wait.value.then(()=>{if(generation===globalThis.webMailboxGeneration&&_pthread_self()===pthread_ptr)checkMailbox()});','우편함 보호');
}
// 화면 쪽에는 오류 문장만 온다. 엔진 스레드 안에서 오류가 난 자리(호출 순서)도 남긴다.
export function patchErrorStack(source){
 return once(source,'self.onmessage=handleMessage}function startWasmWorker(','self.onmessage=handleMessage;self.addEventListener("error",e=>{try{err("[web-engine] error stack: "+String(e.error&&e.error.stack||e.message).replace(/blob:[^\\s)]*:(\\d+:\\d+)/g,"js:$1").slice(0,1500))}catch(ex){}})}function startWasmWorker(','엔진 오류 기록');
}
