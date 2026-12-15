// 가져오기 워커의 완료와 오류만 처리한다. 진행 알림은 호출자가 표시한다.
export function finishGameFileWorker(data:{done?:unknown;changed?:boolean;error?:string;progress?:string},terminate:()=>void,reload:()=>void):boolean|undefined{
 if(data.error){terminate();throw Error(data.error);}
 if(data.done){
  terminate();
  // 파일 교체 직후 같은 문서에서 코어를 시작하지 않고 새 실행 환경을 만든다.
  if(data.changed){reload();return false;}
  return true;
 }
}
