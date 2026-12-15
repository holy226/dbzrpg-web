// 캡처 수·코어 판정·세이브 보존을 실제 증거 파일과 대조한다.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
const out='local/feedback/qa3';
const result=JSON.parse(readFileSync(out+'/result.json','utf8'));
const log=readFileSync(out+'/console.txt','utf8');
const scenes=['field','status','cards','shop','face','choices','name','scroll','battle','scouter','damage','result'];
const checks={done:result.done===true,errors:result.errors.length===0,saves:result.savesUnchanged===true,
 muted:result.chromeCommandLine.includes('--mute-audio'),
 native:log.includes('[QA3_CHECKS] spacing=true bold=true font-restored=true small-digits=true tone=true'),
 lifetime:log.includes('[QA3_LIFETIME] passed=24'),
 source:JSON.parse(readFileSync(out+'/fixture.json','utf8')).sourceUnchanged===true};
for(const prefix of ['before','after'])for(const scene of scenes){
 const tag=prefix+'-'+scene,shot=result.shots.find(s=>s.tag===tag);
 checks[tag]=!!shot&&shot.canvas.width===1280&&shot.canvas.height===960&&existsSync(out+'/'+tag+'.png');
 const audit=log.match(new RegExp('\\[QA3_WINDOWS\\] '+tag+' windows=(\\d+) candidates=(\\d+) touches=(\\d+) clipped=(\\d+)'));
 checks['audit-'+tag]=!!audit&&Number(audit[1])>0&&Number(audit[4])===0;
 if(scene==='name')checks['name-pixels-'+prefix]=!!audit&&Number(audit[2])>=8;
}
const metrics=[...log.matchAll(/\[QA3_METRICS\] enabled=(false|true) digit_gap=(\d+) kanji_ink=(\d+) tone_pixel_writes=(\d+)/g)];
checks.metrics=metrics.some(m=>m[1]==='false')&&metrics.some(m=>m[1]==='true');
checks.noException=!/Game threw an exception|memory access out of bounds/.test(log);
writeFileSync(out+'/assertions.json',JSON.stringify({checks,passed:Object.values(checks).every(Boolean)},null,2));
if(!Object.values(checks).every(Boolean))throw Error('QA3 판정 실패: '+Object.entries(checks).filter(([,v])=>!v).map(([k])=>k).join(', '));
console.log('QA3: 24장 고해상도 캡처·창 경계·숫자/굵기/재착색·24자 수명·세이브 보존 통과');
