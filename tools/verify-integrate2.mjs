// 통합 실행에서 이전 프로필·패치 설치·필수 화면·세이브 보존을 검사한다.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {analyzeText,parseText} from './screen-audit-analyze.mjs';
const out=resolve('local/feedback/integrate2');
const read=path=>JSON.parse(readFileSync(`${out}/${path}`,'utf8'));
const migrated=read('new-game/migration.json');
const config=migrated.find(entry=>entry.config.webDisplayProfile==='noto-h2-v3')?.config;
assert.ok(config,'새 프로필로 자동 이전한 실제 번들이 있어야 한다');
const paths=['Web/text_shadow.rb','Web/data_cache.rb','Web/performance.rb','Web/screen_layout.rb','Web/image_text.rb'];
assert.deepEqual(config.preloadScript.filter(path=>paths.includes(path)),paths);
const gameLog=readFileSync(`${out}/new-game/runner-log.txt`,'utf8');
for(const marker of ['Image text parser probes passed','Image text atlas header probes passed','Image text rendered: 文字_Z3','Screen layout ready: item=640x480 help=112'])assert.ok(gameLog.includes(marker),marker);
for(const scene of ['title-menu','new-game-dialogue'])assert.ok(existsSync(`${out}/new-game/${scene}.png`),scene);
const audit=read('screen-audit/result.json');
assert.equal(audit.done,true);assert.deepEqual(audit.errors,[]);assert.ok(!audit.sceneErrors?.length);
assert.equal(audit.savesUnchanged,true);assert.ok(audit.chromeCommandLine.includes('--mute-audio'));
for(const tag of ['02-menu','03-status','05-item'])assert.ok(audit.shots.some(shot=>shot.tag===tag),tag);
const text=readFileSync(`${out}/screen-audit/diagnostic.txt`,'utf8');
// 아틀라스 생성용 중간 Bitmap은 화면 창이 아니다. 실제 아이템 창 내용만 판정한다.
const itemRows=parseText(readFileSync(`${out}/screen-audit/console.txt`,'utf8')+'\n'+text)
  .filter(row=>row.scene==='05-item'&&row.bw===608&&[80,336].includes(row.bh));
assert.ok(itemRows.some(row=>row.bh===80&&row.y>=32),'설명 둘째 줄 기록 필요');
assert.ok(itemRows.some(row=>row.bh===336&&row.x>500),'오른쪽 수량 기록 필요');
const itemBounds=analyzeText(itemRows).bounds;
assert.deepEqual(itemBounds,[],'아이템 창 경계 초과가 없어야 한다');
writeFileSync(`${out}/assertions.json`,JSON.stringify({passed:true,profile:config.webDisplayProfile,patches:paths,shots:audit.shots.length,savesUnchanged:true,itemBounds:0},null,2));
console.log('통합 이전·이미지 글자·화면·세이브 검증 통과');
