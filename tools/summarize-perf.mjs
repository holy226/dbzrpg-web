// 완료한 실행의 원시 구간만 집계한다. 서로 다른 공유 GPU 부하를 보정하지 않는다.
import {readFileSync,writeFileSync} from 'node:fs';
const base='local/feedback/lane-perf',result={runs:{},loadingSource:{}};
for(const name of ['baseline-4','texture1-1','atlas1-1']){
 const run=JSON.parse(readFileSync(`${base}/${name}/measure.json`,'utf8'));
 const row=result.runs[name]={status:run.status,samples:{}};
 if(run.status!=='complete')continue;
 for(const [scene,sample]of Object.entries(run.samples)){
  const frames=sample.frames.reduce((n,f)=>n+f.frames,0),ms=sample.frames.reduce((n,f)=>n+f.ms,0);
  const begin=sample.frames[0].at,end=sample.frames.at(-1).at+300;
  const ops={};for(const op of run.ops.filter(op=>op.scene===scene&&op.at>=begin&&op.at<=end)){
   const sum=ops[op.op]??={count:0,ms:0,maxMs:0};sum.count+=op.count;sum.ms+=op.ms;sum.maxMs=Math.max(sum.maxMs,op.maxMs);
  }
  for(const op of Object.values(ops)){op.msPerCall=op.ms/op.count;op.msPerFrame=op.ms/frames;}
  row.samples[scene]={frames,ms,fps:frames*1000/ms,frameMs:ms/frames,ops};
 }
}
const source=JSON.parse(readFileSync(`${base}/loading-source-check.json`,'utf8'));
const median=values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)];
for(const group of ['before','after']){
 const rows=source[group];
 result.loadingSource[group]={runs:rows.map(r=>({id:r.id,status:r.status,rawMs:r.spans['Scene_File#read_save_data']?.[0]?.[0]})),rawMedianMs:median(rows.map(r=>r.spans['Scene_File#read_save_data'][0][0]))};
}
writeFileSync(base+'/summary.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
