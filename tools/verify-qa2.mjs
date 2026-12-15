// 완료 신호만으로 성공 처리하지 않고 실제 코어 검사·캡처·세이브를 대조한다.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
const out='local/feedback/qa2';
const result=JSON.parse(readFileSync(out+'/result.json','utf8'));
const log=readFileSync(out+'/diagnostic.txt','utf8');
const inventory=JSON.parse(readFileSync(out+'/inventory.json','utf8'));
assert.equal(result.done,true);assert.deepEqual(result.errors,[]);
assert.equal(result.savesUnchanged,true);assert.ok(result.chromeCommandLine.includes('--mute-audio'));
assert.deepEqual(result.shots.map(s=>s.tag),['before-field','before-status','after-field','after-status','after-gc-field']);
for(const shot of result.shots){assert.deepEqual(shot.canvas,{width:1280,height:960});assert.ok(existsSync(`${out}/${shot.tag}.png`));}
const rounds=[...log.matchAll(/\[QA2_GC\] round=(\d+) glyph=(\S+) opacity=(\d+)/g)];
assert.deepEqual(rounds.map(m=>+m[1]),Array.from({length:24},(_,i)=>i+1));
assert.equal(new Set(rounds.map(m=>m[2])).size,24);
assert.ok(rounds.every(m=>+m[3]>0&&+m[3]<=96));
assert.ok(log.includes('[QA2_CHECKS] passed=24 font-restored=true opacity=true unmapped=true disposed=true'));
assert.ok(!/Game threw an exception|memory access out of bounds/.test(log));
assert.deepEqual(inventory.fontMissing,[]);assert.equal(inventory.regions.length,24);
assert.ok(inventory.regions.every(r=>JSON.stringify(r.colors)==='[[0,0,0,255]]'));
const summary={passed:true,glyphs:24,gcCycles:24,logicalTileBounds:true,fontRestored:true,opacity:true,savesUnchanged:true,shots:result.shots.length};
writeFileSync(out+'/assertions.json',JSON.stringify(summary,null,2));console.log(summary);
