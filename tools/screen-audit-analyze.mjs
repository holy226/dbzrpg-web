// 글자 폭과 표시 사각형에 따른 보수적인 후보 검출. 픽셀 확정 판정은 아니다.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
export function analyzeText(input){
 const unique=new Map(input.map(r=>[JSON.stringify(r),r])),rows=[...unique.values()];
 const ink=r=>{const w=Math.min(r.w,r.tw),h=r.th;return{x:r.x+(r.align===1?(r.w-w)/2:r.align===2?r.w-w:0),y:r.y+(r.h-h)/2,w,h};};
 const bounds=[],compressed=[],overlaps=[];
 for(const r of rows){const p=ink(r);if(p.x<0||p.y<0||p.x+p.w>r.bw||p.y+p.h>r.bh)bounds.push(r);if(r.tw>r.w)compressed.push({...r,ratio:r.w/r.tw});}
 for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
  const a=rows[i],b=rows[j];if(a.scene!==b.scene||a.bitmap!==b.bitmap||a.text===b.text)continue;
  const p=ink(a),q=ink(b),w=Math.min(p.x+p.w,q.x+q.w)-Math.max(p.x,q.x),h=Math.min(p.y+p.h,q.y+q.h)-Math.max(p.y,q.y);
  if(w>2&&h>2)overlaps.push({a,b,width:w,height:h});
 }
 return{rows,bounds,compressed,overlaps};
}
export function parseText(log){return [...log.matchAll(/\[SA_TEXT\]\t([^\n\r]+)/g)].map(m=>{const f=m[1].split('\t'),keys=['bitmap','bw','bh','x','y','w','h','tw','th','size','align'];return{scene:f[0],...Object.fromEntries(keys.map((k,i)=>[k,Number(f[i+1])])),text:f.slice(12).join('\t')};});}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const dir=resolve(process.argv[2]??'local/feedback/lane-screen-audit/baseline3');
 const log=readFileSync(dir+'/diagnostic.txt','utf8')+'\n'+readFileSync(dir+'/console.txt','utf8');
 const result=analyzeText(parseText(log));
 writeFileSync(dir+'/analysis.json',JSON.stringify(result,null,2));
 const scenes=[...new Set(result.rows.map(r=>r.scene))];
 const summary=scenes.map(scene=>({scene,texts:result.rows.filter(r=>r.scene===scene).length,bounds:result.bounds.filter(r=>r.scene===scene).length,compressed:result.compressed.filter(r=>r.scene===scene).length,overlaps:result.overlaps.filter(r=>r.a.scene===scene).length}));
 writeFileSync(dir+'/summary.json',JSON.stringify(summary,null,2));console.log(JSON.stringify(summary,null,2));
}
