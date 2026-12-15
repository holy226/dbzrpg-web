// 실제 코어가 남긴 좌표·캡처·세이브 해시를 비교하는 표시 회귀시험이다.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {analyzeText,parseText} from './screen-audit-analyze.mjs';
const root=resolve('local/feedback/lane-screen-audit');
const read=run=>JSON.parse(readFileSync(`${root}/${run}/result.json`,'utf8'));
const finalRun=process.argv[2]??'pixel-final-v2';
const baseline=read('verified'),after=read(finalRun);
assert(baseline.done&&after.done,'순회 완료 신호 필요');
assert(after.savesUnchanged,'세이브 해시 보존 필요');
assert.deepEqual(after.errors,[]);
const log=run=>readFileSync(`${root}/${run}/console.txt`,'utf8');
const before=analyzeText(parseText(log('verified'))),fixed=analyzeText(parseText(log(finalRun)));
const beforeItem=before.bounds.filter(r=>r.scene==='05-item'),afterItem=fixed.bounds.filter(r=>r.scene==='05-item');
assert(beforeItem.some(r=>r.y>=r.bh),'수정 전 설명 잘림 재현 필요');
assert(beforeItem.some(r=>r.x+r.tw>r.bw),'수정 전 수량 잘림 재현 필요');
assert.equal(afterItem.length,0,'수정 후 아이템 글자 픽셀 경계 경고');
for(const tag of ['05-item','11-shop','12-shop-buy','13-shop-sell','21-battle','22-battle-skills','23-scouter','24-battle-result']){
 assert(after.shots.some(s=>s.tag===tag),tag+' 실제 캡처 누락');
 assert(existsSync(`${root}/${finalRun}/${tag}.png`));
}
assert(!after.sceneErrors?.length,'최종 보충 순회 장면 오류');
const result={passed:true,baselineItemBounds:beforeItem.length,finalItemBounds:afterItem.length,shots:after.shots.map(s=>s.tag),savesUnchanged:after.savesUnchanged};
writeFileSync(root+'/regression.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
