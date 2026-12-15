// 실제 게임 로그로 한 탭·한 이동, 반복 지연, 화자 간격, 경계 픽셀을 판정한다.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const dir='local/feedback/qa1/'+(process.argv[2]??'after');
const r=JSON.parse(readFileSync(dir+'/result.json','utf8'));
const log=readFileSync(dir+'/console.txt','utf8');
assert.equal(r.done,true);assert.deepEqual(r.errors,[]);
assert.deepEqual(r.viewport,[390,844]);assert.equal(r.dpr,3);
assert.deepEqual(r.canvas,{width:1280,height:960});
assert.deepEqual(r.taps.map(t=>t.label),['center','center','center','center','center','edge','edge','edge','edge','edge','jitter','natural','hold'],'예정한 12회 탭과 길게 누르기가 모두 있어야 함');
for(const tap of r.taps.filter(t=>t.label!=='hold')){
 assert.equal(tap.changes.length,1,`${tap.label}: 한 탭은 한 번만 이동해야 함`);
 const m=tap.changes[0].match(/QA_CURSOR\] (\d+) (\d+) (\d+)/);
 assert.equal(+m[2]-+m[1],2,`${tap.label}: 두 열 메뉴에서 한 행만 이동해야 함`);
}
const hold=r.taps.find(t=>t.label==='hold');
assert.ok(hold.changes.length>=2,'길게 누르면 반복해야 함');
const frames=hold.changes.map(s=>+s.match(/ (\d+)$/)[1]);
assert.equal(frames[1]-frames[0],23,'게임 기본 첫 반복 지연은 23프레임이어야 함');
for(let i=2;i<frames.length;i++)assert.equal(frames[i]-frames[i-1],6,'후속 반복은 게임 기본 6프레임이어야 함');
const expanded=log.match(/\[QA_EXPANDED\] (.*)/)?.[1];
assert.ok(expanded,'변환 후 원문 로그 필요');
const text=JSON.parse(expanded.replace(/\\x00/g,'\\u0000'));
assert.match(text,/\S 「/,'화자와 여는 따옴표 사이 간격 필요');
assert.match(log,/\[QA_PIXELS\].*ink=[1-9]\d* differences=0/,'경계 첫 글자가 안쪽 기준과 같아야 함');
assert.ok(log.includes('[QA_SPACING_CASES] passed=6 idempotent=true'),'실제 Ruby의 간격·공백 보존·중복 적용 검사 필요');
const result={passed:true,shortTaps:r.taps.filter(t=>t.label!=='hold').length,holdMoves:hold.changes.length,repeatFrames:frames,spacing:true,edgePixelsEqual:true};
writeFileSync(dir+'/assertions.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
