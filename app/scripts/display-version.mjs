// 화면에 보이는 판 번호. 내부 캐시 판(해시)과 별개로 커밋 수를 써서 v1.0.N 형태로 올라간다.
import { execFileSync } from 'node:child_process';
export function gitCommitCount(run=()=>execFileSync('git',['rev-list','--count','HEAD'],{encoding:'utf8'})){
  try{return Number(String(run()).trim())||0;}catch{return 0;}
}
export function displayVersion(count){return `v1.0.${count>0?count:0}`;}
