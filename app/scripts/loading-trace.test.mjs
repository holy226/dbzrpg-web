import {expect,it} from 'vitest';
import {replayCache,summarizeRange} from '../../tools/loading-trace.mjs';

it('범위에 시작한 요청과 실제 읽기의 바이트·시간을 분리하고 ZIP 구간에 겹친 바이트만 귀속한다',()=>{
 const measure={events:[],workers:[{i:0,io:{requests:[[99,0,8,9,2097152],[100,4,8,2,2097152],[150,12,70000,3,2097152],[200,0,8,9,2097152]],actual:[[110,0,16,12,5,2097152],[160,8,16,16,7,2097152]],dropped:3}}]};
 const result=summarizeRange(measure,100,200,[{path:'a',offset:0,end:8,size:8},{path:'b',offset:8,end:24,size:16}]);
 expect(result.io.requests).toEqual({count:2,bytes:70008,ms:5,maxMs:3});
 expect(result.io.actual).toEqual({count:2,bytes:28,ms:12,maxMs:7});
 expect(result.requestLengthBins).toEqual({'0':0,'1-4096':1,'4097-16384':0,'16385-32768':0,'32769-65536':0,'65537+':1});
 expect(result.actualEntries).toEqual([{path:'b',count:2,bytes:20,ms:12,maxMs:7},{path:'a',count:1,bytes:8,ms:5,maxMs:5}]);
 expect(result.dropped).toBe(3);
});

it('콘솔 접두사와 접미사를 허용하고 Ruby 시각으로 멈춤·자산·누적 스냅샷을 집계한다',()=>{
 const result=summarizeRange({workers:[],events:[
  {time:9999,text:'runner: [LP_GAP]\t150\t80 [stdout]'},
  {time:9999,text:'runner: [LP_GAP]\t200\t90'},
  {time:0,text:'[LP_ASSET]\t120\tbitmap\tGraphics/a.png\t40 [stdout]'},
  {time:0,text:'[LP_ASSET]\t140\tload_data\tData/Map001.rvdata\t30'},
  {time:150,text:'[LP_ASSET]\t900\tbitmap\toutside\t100'},
  {time:0,text:'[LP_TOTAL]\t130\tbitmap\t4\t100.5'},
  {time:0,text:'[LP_TOTAL]\t180\tbitmap\t5\t130.5'},
  {time:120,text:'[LP_GAP]\tbroken\t100'},
 ]},100,200);
 expect(result.frameGaps).toMatchObject({count:1,totalMs:80,maxMs:80,events:[{time:150,gapMs:80}]});
 expect(result.assets).toMatchObject({count:2,ms:70,maxMs:40,blockingMs:40});
 expect(result.assets.byKind).toEqual([{kind:'bitmap',count:1,ms:40,maxMs:40},{kind:'load_data',count:1,ms:30,maxMs:30}]);
 expect(result.blockingAssets).toEqual([{kind:'load_data',count:1,overlapMs:30},{kind:'bitmap',count:1,overlapMs:20}]);
 expect(result.totals).toEqual([{time:130,kind:'bitmap',calls:4,totalMs:100.5},{time:180,kind:'bitmap',calls:5,totalMs:130.5}]);
});

it('블록 LRU는 재사용 때 순서를 갱신하고 오래된 블록을 제거한다',()=>{
 const requests=[[0,0,8,0,2097152],[1,65536,8,0,2097152],[2,1,8,0,2097152],[3,131072,8,0,2097152],[4,65536,8,0,2097152]];
 expect(replayCache(requests,{blockSize:65536,blockCount:2,crossBlock:false})).toMatchObject({hit:1,miss:4,bypass:0,requestedBytes:40,fetchedBytes:262144,peakBytes:131072,blobSize:2097152});
});

it('경계 횡단·큰 요청·0길이는 우회하고 EOF에서는 실제 slice 바이트만 센다',()=>{
 const size=1048586;
 const requests=[[0,65530,20,0,size],[1,0,70000,0,size],[2,0,0,0,size],[3,1048580,20,0,size],[4,size,10,0,size],[5,0,10,0,500]];
 expect(replayCache(requests,{blockSize:65536,blockCount:8})).toMatchObject({hit:1,miss:1,bypass:3,excluded:1,requestedBytes:70050,fetchedBytes:70030,peakBytes:10,blobSize:size});
});

it('파일 식별자가 없는 재생은 최대 크기의 큰 Blob만 대상으로 하고 작은 파일은 제외한다',()=>{
 const result=replayCache([[0,0,8,0,100],[1,0,8,0,1048576],[2,8,8,0,2097152],[3,16,8,0,2097152]],{blockSize:16384,blockCount:32});
 expect(result).toMatchObject({hit:1,miss:1,excluded:2,requestedBytes:16,fetchedBytes:16384,peakBytes:16384});
 expect(result.limitations.join(' ')).toContain('Blob');
 expect(replayCache([[0,0,8,0,100]],{blockSize:16384,blockCount:32})).toMatchObject({hit:0,miss:0,excluded:1,requestedBytes:0});
 expect(()=>replayCache([],{blockSize:0,blockCount:1})).toThrow();
 expect(()=>summarizeRange({},200,100)).toThrow();
});

it('계측하지 않은 이전 sync 기록을 0으로 주장하지 않고 새 sync 읽기는 파일별로 집계한다',()=>{
 expect(summarizeRange({workers:[{io:{requests:[],actual:[]}}]},0,100).io.sync).toMatchObject({instrumented:false,status:'not instrumented',count:null});
 const result=summarizeRange({workers:[{io:{requests:[],actual:[],sync:[[10,0,10,8,2,'save.dat'],[20,8,10,-28,3,'save.dat'],[99,0,8,8,99,'other']]}}]},0,50);
 expect(result.io.sync).toEqual({instrumented:true,status:'instrumented',partial:false,count:2,bytes:8,ms:5,maxMs:3,requestedBytes:20,errors:1});
 expect(result.syncFiles).toEqual([{path:'save.dat',count:2,bytes:8,ms:5,maxMs:3,requestedBytes:20,errors:1}]);
});

it('작은 Blob의 읽기를 묶음 ZIP 구간에 잘못 귀속하지 않는다',()=>{
 const result=summarizeRange({workers:[{io:{requests:[],actual:[[10,0,8,8,1,2097152,'bundle.mkxpz'],[20,0,8,8,2,64,'small.dat']]}}]},0,50,[{path:'Graphics/a',offset:0,end:8}]);
 expect(result.io.actual).toEqual({count:2,bytes:16,ms:3,maxMs:2});
 expect(result.actualEntries).toEqual([{path:'Graphics/a',count:1,bytes:8,ms:1,maxMs:1}]);
 expect(result.actualFiles).toEqual([{path:'small.dat',blobSize:64,count:1,bytes:8,ms:2,maxMs:2},{path:'bundle.mkxpz',blobSize:2097152,count:1,bytes:8,ms:1,maxMs:1}]);
});

it('바쁜 I/O 워커 수집이 실패하면 다른 빈 워커가 있어도 부분 집계임을 드러낸다',()=>{
 const result=summarizeRange({workers:[{i:0,error:'worker 시간 초과'},{i:1,io:{requests:[],actual:[],sync:[]}}]},0,100);
 expect(result.collection).toEqual({workers:{total:2,collected:1},missingWorkers:[{i:0,error:'worker 시간 초과'}],partial:true});
 expect(result.io.sync).toMatchObject({instrumented:true,partial:true,count:0});
 expect(result.limitations.join(' ')).toContain('수집 실패분');
 const complete=summarizeRange({workers:[{i:0,io:{requests:[],actual:[],sync:[]}}]},0,100);
 expect(complete.collection).toEqual({workers:{total:1,collected:1},missingWorkers:[],partial:false});
 expect(complete.io.sync.partial).toBe(false);
});
