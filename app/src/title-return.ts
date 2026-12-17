export function confirmTitleReturn(confirm:(text:string)=>boolean,run:()=>void):boolean{
  if(!confirm('저장하지 않은 진행은 사라집니다. 타이틀로 돌아갈까요?'))return false;
  run();return true;
}
