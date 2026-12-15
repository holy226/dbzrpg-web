import {readFileSync} from 'node:fs';
import {dirname,isAbsolute,relative,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const emptyStats=()=>({count:0,bytes:0,ms:0,maxMs:0});
const inRange=(time,start,end)=>Number.isFinite(time)&&time>=start&&time<end;
const overlap=(a,b,c,d)=>Math.max(0,Math.min(b,d)-Math.max(a,c));
const sorted=(rows)=>rows.sort((a,b)=>b.ms-a.ms||b.bytes-a.bytes||String(a.path??a.kind).localeCompare(String(b.path??b.kind)));
function add(stats,bytes,ms){stats.count++;stats.bytes+=bytes;stats.ms+=ms;stats.maxMs=Math.max(stats.maxMs,ms);}
function assetStats(){return {count:0,ms:0,maxMs:0};}
function addAsset(stats,ms){stats.count++;stats.ms+=ms;stats.maxMs=Math.max(stats.maxMs,ms);}
function numericTail(value){
 const match=String(value??'').match(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?(?=\s|$)/i);
 return match?Number(match[0]):NaN;
}
function parseEvents(events){
 const parsed={gaps:[],assets:[],totals:[]};
 for(const event of events??[])for(const line of String(event.text??'').split(/\r?\n/)){
  const marker=line.match(/\[LP_(GAP|ASSET|TOTAL)\]\t/);
  if(!marker)continue;
  const fields=line.slice(marker.index+marker[0].length).split('\t'),time=Number(fields[0]);
  if(!Number.isFinite(time)||fields[0].trim()==='')continue;
  if(marker[1]==='GAP'){
   const gapMs=numericTail(fields[1]);
   if(gapMs>=0&&Number.isFinite(gapMs))parsed.gaps.push({time,gapMs});
  }else if(marker[1]==='ASSET'){
   const ms=numericTail(fields[3]);
   if(fields[1]&&fields[2]!==undefined&&ms>=0&&Number.isFinite(ms))parsed.assets.push({time,kind:fields[1],path:fields[2],ms});
  }else{
   const calls=Number(fields[2]),totalMs=numericTail(fields[3]);
   if(fields[1]&&Number.isInteger(calls)&&calls>=0&&Number.isFinite(totalMs)&&totalMs>=0)parsed.totals.push({time,kind:fields[1],calls,totalMs});
  }
 }
 return parsed;
}
function unionMs(intervals){
 const rows=intervals.filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0]);
 let total=0,start=0,end=0,first=true;
 for(const [a,b]of rows){
  if(first||a>end){if(!first)total+=end-start;start=a;end=b;first=false;}
  else end=Math.max(end,b);
 }
 return first?0:total+end-start;
}

// 시각은 시작 포함·끝 제외로 걸러낸다. Ruby 출력은 브라우저 수신 시각을 쓰지 않는다.
export function summarizeRange(measure,startMs,endMs,entries=[]){
 if(!Number.isFinite(startMs)||!Number.isFinite(endMs)||endMs<startMs)throw Error('유효한 시작·끝 시각이 필요합니다.');
 const io={requests:emptyStats(),actual:emptyStats()},requestLengthBins={'0':0,'1-4096':0,'4097-16384':0,'16385-32768':0,'32769-65536':0,'65537+':0};
 const actualEntries=new Map(),actualFiles=new Map(),syncFiles=new Map();let dropped=0;
 const workers=measure.workers??[],syncWorkers=workers.filter(w=>Array.isArray(w.io?.sync));
 const missingWorkers=workers.filter(w=>!Array.isArray(w.io?.requests)||!Array.isArray(w.io?.actual)).map(w=>({i:w.i,error:w.error??'워커 I/O 미수집'}));
 const collection={workers:{total:workers.length,collected:workers.length-missingWorkers.length},missingWorkers,partial:missingWorkers.length>0};
 const syncInstrumented=syncWorkers.length>0;
 const syncPartial=collection.partial||(syncInstrumented&&syncWorkers.length<collection.workers.collected);
 io.sync=syncInstrumented?{instrumented:true,status:'instrumented',partial:syncPartial,...emptyStats(),requestedBytes:0,errors:0}:{instrumented:false,status:'not instrumented',partial:syncPartial,count:null,bytes:null,ms:null,maxMs:null,requestedBytes:null,errors:null};
 const bundleBlobSize=workers.reduce((max,w)=>(w.io?.actual??[]).reduce((size,row)=>Math.max(size,row[5]??0),max),0);
 const mappedEntries=entries.map(entry=>({...entry,path:entry.path??entry.name,end:entry.end??entry.offset+(entry.size??0)})).filter(e=>Number.isFinite(e.offset)&&Number.isFinite(e.end)&&e.end>=e.offset);
 for(const worker of workers){
  dropped+=worker.io?.dropped??0;
  for(const row of worker.io?.requests??[]){
   const [time,,len,ms]=row;
   if(!inRange(time,startMs,endMs)||!Number.isFinite(len)||len<0||!Number.isFinite(ms)||ms<0)continue;
   add(io.requests,len,ms);
   requestLengthBins[len===0?'0':len<=4096?'1-4096':len<=16384?'4097-16384':len<=32768?'16385-32768':len<=65536?'32769-65536':'65537+']++;
  }
  for(const row of worker.io?.actual??[]){
   const [time,pos,,bytes,ms]=row;
   if(!inRange(time,startMs,endMs)||!Number.isFinite(pos)||!Number.isFinite(bytes)||bytes<0||!Number.isFinite(ms)||ms<0)continue;
   add(io.actual,bytes,ms);
   const blobSize=row[5],path=row[6]??'(이름 없는 Blob '+blobSize+' bytes)',key=path+'\0'+blobSize;
   const file=actualFiles.get(key)??{path,blobSize,...emptyStats()};add(file,bytes,ms);actualFiles.set(key,file);
   if(blobSize!==bundleBlobSize||blobSize<1048576)continue;
   for(const entry of mappedEntries){
    const shared=overlap(pos,pos+bytes,entry.offset,entry.end);
    if(shared<=0)continue;
    const stats=actualEntries.get(entry.path)??{path:entry.path,...emptyStats()};
    add(stats,shared,ms);actualEntries.set(entry.path,stats);
   }
  }
  for(const row of worker.io?.sync??[]){
   const [time,,len,nread,ms,name]=row;
   if(!inRange(time,startMs,endMs)||!Number.isFinite(len)||len<0||!Number.isFinite(nread)||!Number.isFinite(ms)||ms<0)continue;
   const path=name??'(이름 없는 sync 파일)',file=syncFiles.get(path)??{path,...emptyStats(),requestedBytes:0,errors:0};
   for(const stats of [io.sync,file]){add(stats,Math.max(0,nread),ms);stats.requestedBytes+=len;if(nread<0)stats.errors++;}
   syncFiles.set(path,file);
  }
 }
 const parsed=parseEvents(measure.events),gaps=parsed.gaps.filter(e=>inRange(e.time,startMs,endMs)),assets=parsed.assets.filter(e=>inRange(e.time,startMs,endMs));
 const byKind=new Map(),byPath=new Map(),assetTotal=assetStats(),blockingAssets=new Map();
 for(const asset of assets){
  addAsset(assetTotal,asset.ms);
  for(const [map,key,identity]of [[byKind,asset.kind,{kind:asset.kind}],[byPath,asset.kind+'\0'+asset.path,{kind:asset.kind,path:asset.path}]]){
   const stats=map.get(key)??{...identity,...assetStats()};addAsset(stats,asset.ms);map.set(key,stats);
  }
 }
 for(const asset of parsed.assets){
  const shared=unionMs(gaps.map(gap=>[Math.max(startMs,gap.time-gap.gapMs,asset.time-asset.ms),Math.min(endMs,gap.time,asset.time)]));
  if(shared<=0)continue;
  const stats=blockingAssets.get(asset.kind)??{kind:asset.kind,count:0,overlapMs:0};
  stats.count++;stats.overlapMs+=shared;blockingAssets.set(asset.kind,stats);
 }
 return {startMs,endMs,elapsedMs:endMs-startMs,io,collection,requestLengthBins,actualEntries:sorted([...actualEntries.values()]),actualFiles:sorted([...actualFiles.values()]),syncFiles:sorted([...syncFiles.values()]),dropped,eventsDropped:measure.eventsDropped??0,
  frameGaps:{count:gaps.length,totalMs:gaps.reduce((n,e)=>n+e.gapMs,0),maxMs:gaps.reduce((n,e)=>Math.max(n,e.gapMs),0),events:gaps},
  assets:{...assetTotal,blockingMs:unionMs(parsed.assets.map(e=>[Math.max(startMs,e.time-e.ms),Math.min(endMs,e.time)])),byKind:sorted([...byKind.values()]),byPath:sorted([...byPath.values()])},
  blockingAssets:[...blockingAssets.values()].sort((a,b)=>b.overlapMs-a.overlapMs||a.kind.localeCompare(b.kind)),
  totals:parsed.totals.filter(e=>inRange(e.time,startMs,endMs)),
  actions:(measure.actions??[]).filter(e=>inRange(e.time,startMs,endMs)),
  limitations:[
   'I/O는 호출 시작 시각, 자산·프레임은 Ruby 출력 시각으로 구간을 선택합니다. 경계를 걸친 작업의 전체 시간 합계는 경과 시간과 다를 수 있습니다.',
   'ZIP 귀속 바이트는 실제 읽기와 항목 구간의 교집합입니다. 귀속 ms는 교차한 읽기의 전체 시간이며 여러 항목에 중복될 수 있습니다.',
   'ZIP 구간에는 기록에서 최대 크기인 1MiB 이상 Blob만 매핑합니다. 이름이 없는 같은 크기의 Blob은 구분할 수 없습니다. sync 배열이 없는 이전 기록은 미계측입니다.',
   'busy worker 등 수집 실패분은 I/O 집계에 포함되지 않습니다. collection.partial 또는 io.sync.partial이 true이면 표시된 수치는 수집한 워커만의 부분값입니다.',
   '자산 ms와 종류별 멈춤 겹침은 중첩 호출 시 중복될 수 있습니다. blockingMs는 자산 호출 구간의 합집합이며 원인 또는 순수 디코딩 시간의 증거가 아닙니다.',
   'LP_TOTAL은 누적 스냅샷이며 합산하지 않습니다. dropped는 전체 기록의 유실 수로 구간별 귀속을 알 수 없습니다.',
  ]};
}

function sliceBytes(pos,len,size){
 const normalize=value=>value<0?Math.max(size+value,0):Math.min(value,size);
 return Math.max(0,normalize(pos+len)-normalize(pos));
}

// Blob 식별자가 없으므로 최대 크기의 큰 Blob 한 개라는 가정 아래만 재생한다.
export function replayCache(requests,{blockSize,blockCount,crossBlock=false}){
 if(!Number.isSafeInteger(blockSize)||blockSize<=0||!Number.isSafeInteger(blockCount)||blockCount<=0||crossBlock!==false)throw Error('양의 정수 캐시 크기와 crossBlock:false가 필요합니다.');
 const blobSize=requests.reduce((max,row)=>Number.isFinite(row[4])?Math.max(max,row[4]):max,0),cache=new Map();
 const result={hit:0,miss:0,bypass:0,excluded:0,requestedBytes:0,fetchedBytes:0,peakBytes:0,blobSize,
  limitations:['Blob identity가 없어 최대 blobSize인 1MiB 이상 요청만 재생합니다. 같은 크기의 서로 다른 Blob은 구분할 수 없습니다.','재생은 순차 LRU·성공한 읽기를 가정하며 기존 워커의 실제 지연·동시 읽기·실패·디코딩 비용을 예측하지 않습니다.']};
 let residentBytes=0;
 for(const row of requests){
  const [,pos,len,,size]=row;
  if(size!==blobSize||size<1048576||!Number.isFinite(pos)||!Number.isFinite(len)||len<0){result.excluded++;continue;}
  result.requestedBytes+=len;
  const start=Math.floor(pos/blockSize)*blockSize;
  if(len<=0||pos<0||!Number.isSafeInteger(pos)||len>blockSize||pos+len>start+blockSize){
   result.bypass++;result.fetchedBytes+=sliceBytes(pos,len,size);continue;
  }
  if(cache.has(start)){
   result.hit++;const bytes=cache.get(start);cache.delete(start);cache.set(start,bytes);
  }else{
   result.miss++;const bytes=sliceBytes(start,blockSize,size);result.fetchedBytes+=bytes;
   // 실행기와 같이 새 항목을 넣은 후 가장 오래된 항목을 퇴출한다. peak는 퇴출 후 보존량이다.
   cache.set(start,bytes);residentBytes+=bytes;
   if(cache.size>blockCount){const oldest=cache.keys().next().value;residentBytes-=cache.get(oldest);cache.delete(oldest);}
   result.peakBytes=Math.max(result.peakBytes,residentBytes);
  }
 }
 return result;
}

function readLocalJson(input){
 const localRoot=resolve(dirname(fileURLToPath(import.meta.url)),'../local'),file=resolve(input),rel=relative(localRoot,file);
 if(!rel||rel==='..'||rel.startsWith('..\\')||rel.startsWith('../')||isAbsolute(rel))throw Error('측정 JSON과 항목 JSON은 이 작업 폴더의 local/ 아래에 두세요.');
 return JSON.parse(readFileSync(file,'utf8'));
}
function cli(){
 const [measurePath,entriesPath]=process.argv.slice(2);
 if(!measurePath)throw Error('사용법: node tools/loading-trace.mjs local/measure.json [local/entries.json]');
 const measure=readLocalJson(measurePath),entryFile=entriesPath?readLocalJson(entriesPath):[],entries=Array.isArray(entryFile)?entryFile:entryFile.entries;
 const times=[...(measure.events??[]).map(e=>e.time),...(measure.actions??[]).map(e=>e.time)];
 const parsed=parseEvents(measure.events);for(const values of Object.values(parsed))for(const event of values)times.push(event.time);
 for(const worker of measure.workers??[])for(const kind of ['requests','actual','sync'])for(const row of worker.io?.[kind]??[])times.push(row[0]);
 const validTimes=times.filter(Number.isFinite),startMs=validTimes.reduce((a,b)=>Math.min(a,b),Infinity),endMs=validTimes.reduce((a,b)=>Math.max(a,b),-Infinity);
 const allRequests=(measure.workers??[]).flatMap(w=>w.io?.requests??[]),maxBlobSize=allRequests.reduce((max,row)=>Math.max(max,row[4]??0),0);
 const cacheComparisons=[[16384,32],[32768,16],[65536,8],[131072,4]].map(([blockSize,blockCount])=>{
  const workers=(measure.workers??[]).map(w=>({i:w.i,...replayCache((w.io?.requests??[]).filter(row=>row[4]===maxBlobSize),{blockSize,blockCount,crossBlock:false})}));
  const total={hit:0,miss:0,bypass:0,requestedBytes:0,fetchedBytes:0,peakBytes:0};
  for(const worker of workers)for(const key of Object.keys(total))total[key]+=worker[key];
  return {blockSize,blockCount,...total,workers};
 });
 console.log(JSON.stringify({summary:summarizeRange(measure,Number.isFinite(startMs)?startMs:0,Number.isFinite(endMs)?endMs+1:0,entries??[]),cacheComparisons,
  limitations:['캐시 비교는 전체 기록을 워커별로 독립 재생합니다. peakBytes 합계는 워커별 최대 보존량 합의 상한이며 실제 동시 메모리 최대값이 아닙니다.','이 비교는 읽기 바이트·재사용의 추정이며 실측 성능 개선을 의미하지 않습니다.']},null,2));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{cli();}catch(error){console.error(error.message);process.exitCode=1;}
}
