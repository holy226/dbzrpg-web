import {expect,it} from 'vitest';
import {runInNewContext} from 'node:vm';
import {classifyMovementSegment,injectLoadingRunner,installLoadingMute,parseLoadingEvent} from '../../tools/loading-harness.mjs';

const source=`
async function boot(moduleArg){var Module=moduleArg;
 const readOPFSBlobRange=async(blob,pos,len)=>new Uint8Array(await blob.slice(pos,pos+len).arrayBuffer());
 return {Module,read:async(blob,pos,len)=>{let data=await readOPFSBlobRange(blob,pos,len);return data;}};
}
function syncRead(accessHandle,data,pos,len){try{return accessHandle.read(data,{at:pos})}catch(e){if(e.name=="TypeError"){return-28}return-29}}
function remember(accessHandle,fileHandle){let accessID;accessID=wasmfsOPFSAccessHandles.allocate(accessHandle);return accessID;}
globalThis.boot=boot;globalThis.syncRead=syncRead;globalThis.remember=remember;
`;
function runtime(limit=200000,hasBlob=true,runnerSource=source){
 const logs=[],originals=[],sandbox={console:{log:(...args)=>logs.push(args)},performance,Date,Uint8Array,
  wasmfsOPFSAccessHandles:{allocate:handle=>handle},Blob:hasBlob?class extends Blob{}:undefined};
 runInNewContext(injectLoadingRunner(runnerSource,{limit}),sandbox);
 return {sandbox,logs,originals};
}

it('작은 Blob도 실제 읽기와 요청을 기록하고 LP 출력만 콘솔로 보낸다',async()=>{
 const {sandbox,logs,originals}=runtime(),api=await sandbox.boot({print:(...args)=>originals.push(args),printErr:(...args)=>originals.push(args)});
 const blob=new sandbox.Blob([new Uint8Array([10,20,30,40])]);blob.__lpName='small.dat';
 expect([...await api.read(blob,1,2)]).toEqual([20,30]);
 expect(sandbox.__lpIO.requests[0].slice(1,3)).toEqual([1,2]);
 expect(sandbox.__lpIO.requests[0][6]).toBe('small.dat');
 expect(sandbox.__lpIO.actual[0].slice(1,4)).toEqual([1,2,2]);
 expect(sandbox.__lpIO.actual[0][6]).toBe('small.dat');
 api.Module.print('regular');api.Module.printErr('[LP_GAP]\t100\t70');
 expect(originals).toEqual([['regular']]);expect(logs.at(-1)).toEqual(['[LP_GAP]\t100\t70']);
});

it('워커 기록 배열은 제한을 넘기지 않고 유실을 센다',async()=>{
 const {sandbox}=runtime(2),api=await sandbox.boot({}),blob=new sandbox.Blob(['abc']);
 await api.read(blob,0,1);await api.read(blob,1,1);await api.read(blob,2,1);
 expect(sandbox.__lpIO.requests).toHaveLength(2);expect(sandbox.__lpIO.actual).toHaveLength(2);expect(sandbox.__lpIO.dropped).toBe(2);
});

it('첫 Blob 읽기 Promise가 끝나지 않아도 진입 메타데이터와 단발 진단 로그를 남긴다',async()=>{
 const hanging=source.replace('async(blob,pos,len)=>new Uint8Array(await blob.slice(pos,pos+len).arrayBuffer())','()=>new Promise(()=>{})');
 const {sandbox,logs}=runtime(2,true,hanging),api=await sandbox.boot({}),blob=new sandbox.Blob(['abcd']);blob.name='fixture.mkxpz';
 void api.read(blob,1,2);void api.read(blob,2,1);
 expect(sandbox.__lpIO.firstRequest).toMatchObject({size:4,pos:1,len:2,name:'fixture.mkxpz',time:expect.any(Number)});
 expect(sandbox.__lpIO.requests).toHaveLength(0);
 expect(logs).toHaveLength(1);expect(logs[0][0]).toBe('[loading-io-first]');
 expect(JSON.parse(logs[0][1])).toEqual({size:4,pos:1,len:2,name:'fixture.mkxpz'});
});

it('AudioWorklet처럼 Blob이 없는 전역에서도 주입이 안전하다',()=>{
 const {sandbox}=runtime(2,false);
 expect(sandbox.__lpIO).toMatchObject({requests:[],actual:[],sync:[],dropped:0});
});

it('sync 읽기의 파일명·실제 바이트·실패 코드를 기록하고 실행기의 오류 반환을 보존한다',()=>{
 const {sandbox}=runtime(2),bytes=new Uint8Array(8),handle={read:()=>3};
 sandbox.remember(handle,{name:'Save01.rvdata'});
 expect(sandbox.syncRead(handle,bytes,5,8)).toBe(3);
 expect(sandbox.__lpIO.sync[0].slice(1,4)).toEqual([5,8,3]);expect(sandbox.__lpIO.sync[0][5]).toBe('Save01.rvdata');
 handle.read=()=>{const error=new Error('invalid');error.name='TypeError';throw error;};
 expect(sandbox.syncRead(handle,bytes,9,8)).toBe(-28);
 expect(sandbox.__lpIO.sync[1][3]).toBe(-28);
 handle.read=()=>{throw Error('failed');};
 expect(sandbox.syncRead(handle,bytes,9,8)).toBe(-29);expect(sandbox.__lpIO.sync).toHaveLength(2);expect(sandbox.__lpIO.dropped).toBe(1);
});

it('실행기 구조 변경이나 중복 계측을 조용히 허용하지 않는다',()=>{
 expect(()=>injectLoadingRunner(source.replace('var Module=moduleArg;','var Module=other;'))).toThrow();
 expect(()=>injectLoadingRunner(injectLoadingRunner(source))).toThrow();
 expect(()=>injectLoadingRunner(source,{limit:0})).toThrow();
});

it('첫 LP 시각으로 정수 시간대 차이를 보정하고 원래 시각과 offset을 보존한다',()=>{
 const first=parseLoadingEvent('runner: [LP_BOOT]\t32401000 [stdout]',1000);
 expect(first.clockOffset).toBe(32400000);expect(first.event).toMatchObject({time:1000,rubyTime:1000,originalRubyTime:32401000,text:'runner: [LP_BOOT]\t1000 [stdout]'});
 const next=parseLoadingEvent('[LP_FRAME]\t32401100\tScene_Map\t1\t2\t3\t0\t17\t17\t4\t5\t99\t60\t100\t1',1102,first.clockOffset);
 expect(next.frame).toMatchObject({time:1100,scene:'Scene_Map',map:1,x:2,y:3,win:0,vx:17,vy:17,tx:4,ty:5});
 expect(next.clockOffset).toBe(32400000);
 expect(parseLoadingEvent('[LP_READY]\t32401200\tScene_Db_Status',1200,first.clockOffset).ready).toEqual({time:1200,scene:'Scene_Db_Status'});
 expect(parseLoadingEvent('[LP_GAP]\tnot-a-time\t80',1000)).toBeNull();
 expect(parseLoadingEvent('unrelated',1000)).toBeNull();
});

it('오디오 출력은 컨텍스트당 gain 0 경로로 보내고 재생 호출과 반환은 유지한다',()=>{
 const connections=[];
 class AudioNode{constructor(context){this.context=context;}connect(destination,...args){connections.push({from:this,to:destination,args});return destination;}}
 class HTMLMediaElement{play(){return 'playing';}}
 const context={createGain(){const node=new AudioNode(this);node.gain={value:1};return node;}};
 context.destination=new AudioNode(context);
 const sandbox={AudioNode,HTMLMediaElement};runInNewContext('('+installLoadingMute.toString()+')()',sandbox);
 const source=new AudioNode(context),middle=new AudioNode(context);
 expect(source.connect(context.destination)).toBe(context.destination);
 expect(source.connect(context.destination)).toBe(context.destination);
 expect(source.connect(middle)).toBe(middle);
 expect(connections).toHaveLength(4);expect(connections[0].from.gain.value).toBe(0);
 expect(connections[0].to).toBe(context.destination);expect(connections[1].to).toBe(connections[0].from);expect(connections[2].to).toBe(connections[0].from);
 const media=new HTMLMediaElement();expect(media.play()).toBe('playing');expect(media.muted).toBe(true);
 expect(sandbox.__lpMute).toEqual({installed:true,routed:2,mediaPlays:1});
});

it('목적지 좌표가 같아도 필드 도착과 무작위 전투 진입을 별도 구간으로 분류한다',()=>{
 expect(classifyMovementSegment({scene:'Scene_Map',vx:17,vy:17,win:0})).toBe('map-move');
 expect(classifyMovementSegment({scene:'Scene_Db_Battle',vx:17,vy:17,win:0})).toBe('map-encounter');
 expect(classifyMovementSegment({scene:'Scene_Map',vx:17,vy:17,win:2})).toBeNull();
 expect(classifyMovementSegment({scene:'Scene_Db_Status',vx:17,vy:17,win:0})).toBeNull();
 expect(classifyMovementSegment({scene:'Scene_Map',vx:17,vy:16,win:0})).toBeNull();
 expect(classifyMovementSegment(undefined)).toBeNull();
});
