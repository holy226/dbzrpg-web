// 이 함수는 실행기 맨 앞에서 각 워커의 독립 전역에 실행한다.
function installLoadingIO(limit){
 const io=globalThis.__lpIO={requests:[],actual:[],sync:[],dropped:0,firstRequest:null};
 globalThis.__lpRecord=(kind,row)=>{if(io[kind].length<limit)io[kind].push(row);else io.dropped++;};
 // AudioWorklet에는 Blob이 없으므로 존재 여부를 먼저 확인한다.
 if(typeof Blob!=='undefined'){
  const slice=Blob.prototype.slice;
  Blob.prototype.slice=function(start=0,end=this.size,...rest){
   const part=slice.call(this,start,end,...rest),size=this.size,name=this.name??this.__lpName??null,buffer=part.arrayBuffer.bind(part);
   part.arrayBuffer=async()=>{
    const began=performance.now(),epoch=Date.now(),result=await buffer();
    globalThis.__lpRecord('actual',[epoch,start,end-start,result.byteLength,performance.now()-began,size,name]);
    return result;
   };
   return part;
  };
 }
}
async function __lpReadRange(blob,pos,len,read){
 const began=performance.now(),epoch=Date.now();
 if(!globalThis.__lpIO.firstRequest){
  const first={size:blob.size,pos,len,name:blob.name??null};
  globalThis.__lpIO.firstRequest={...first,time:epoch};
  console.log('[loading-io-first]',JSON.stringify(first));
 }
 const data=await read(blob,pos,len);
 globalThis.__lpRecord('requests',[epoch,pos,len,performance.now()-began,blob.size,null,blob.name??blob.__lpName??null]);
 return data;
}
function __lpReadAccess(accessHandle,data,pos,len){
 const began=performance.now(),epoch=Date.now();let nread=-29;
 try{nread=accessHandle.read(data,{at:pos});return nread;}
 catch(error){nread=error.name==='TypeError'?-28:-29;throw error;}
 finally{globalThis.__lpRecord('sync',[epoch,pos,len,nread,performance.now()-began,accessHandle.__lpName??null]);}
}

// 삽입 위치가 달라지면 계측 누락 대신 명시적으로 실패한다.
export function injectLoadingRunner(source,{limit=200000}={}){
 if(!Number.isSafeInteger(limit)||limit<=0)throw Error('계측 기록 한도는 양의 정수여야 합니다.');
 if(source.includes('globalThis.__lpIO='))throw Error('이미 계측한 실행기입니다.');
 const patches=[
  ['var Module=moduleArg;','var Module=moduleArg;for(const kind of ["print","printErr"]){const original=Module[kind];if(typeof original==="function")Module[kind]=(...args)=>{if(args.some(value=>String(value).includes("[LP_")))console.log(...args);else original(...args);};}'],
  ['let data=await readOPFSBlobRange(blob,pos,len);','let data=await __lpReadRange(blob,pos,len,readOPFSBlobRange);'],
  ['accessID=wasmfsOPFSAccessHandles.allocate(accessHandle)','try{accessHandle.__lpName=fileHandle.name}catch{}accessID=wasmfsOPFSAccessHandles.allocate(accessHandle)'],
  ['try{return accessHandle.read(data,{at:pos})}','try{return __lpReadAccess(accessHandle,data,pos,len)}'],
 ];
 for(const [before,after]of patches){
  if(source.split(before).length!==2)throw Error('실행기 계측 삽입 위치가 변경되었습니다: '+before.slice(0,60));
  source=source.replace(before,after);
 }
 return '('+installLoadingIO.toString()+')('+limit+');\n'+__lpReadRange.toString()+'\n'+__lpReadAccess.toString()+'\n'+source;
}

// 첫 LP와 수신 시각의 차이를 정수 시간 단위로 고정한다. 원본 콘솔은 별도로 보존한다.
export function parseLoadingEvent(text,receivedTime,clockOffset){
 const match=String(text).match(/\[LP_([A-Z_]+)\]\t(\d+)(?=\s|$)/);
 if(!match||!Number.isFinite(receivedTime))return null;
 const originalRubyTime=Number(match[2]);
 if(!Number.isSafeInteger(originalRubyTime))return null;
 const offset=clockOffset??Math.round((originalRubyTime-receivedTime)/3600000)*3600000,rubyTime=originalRubyTime-offset;
 const normalized=String(text).slice(0,match.index)+match[0].replace(match[2],String(rubyTime))+String(text).slice(match.index+match[0].length);
 const result={clockOffset:offset,kind:match[1],event:{time:receivedTime,text:normalized,rawText:String(text),rubyTime,originalRubyTime}};
 const fields=normalized.slice(match.index).split('\t');
 if(match[1]==='FRAME'){
  const [map,x,y,win,vx,vy,tx,ty]=fields.slice(3,11).map(Number);
  if(fields[2]&&[map,x,y,win,vx,vy,tx,ty].every(Number.isFinite))result.frame={time:rubyTime,scene:fields[2],map,x,y,win,vx,vy,tx,ty};
 }
 if(match[1]==='READY'&&fields[2])result.ready={time:rubyTime,scene:fields[2].trim().split(/\s/)[0]};
 return result;
}

// 동일 좌표라도 무작위 전투에 들어간 결과는 필드 이동과 섞어 비교하지 않는다.
export function classifyMovementSegment(frame){
 if(!frame||frame.vx!==17||frame.vy!==17||frame.win!==0)return null;
 if(frame.scene==='Scene_Map')return 'map-move';
 if(frame.scene==='Scene_Db_Battle')return 'map-encounter';
 return null;
}

// 디코딩과 재생 시계는 유지하고 각 시험 문서의 실제 출력 경로만 0으로 만든다.
export function installLoadingMute(){
 if(globalThis.__lpMute?.installed)return;
 const evidence=globalThis.__lpMute={installed:true,routed:0,mediaPlays:0},gains=new WeakMap();
 if(typeof AudioNode!=='undefined'){
  const connect=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(destination,...args){
   if(this.context&&destination===this.context.destination){
    let gain=gains.get(this.context);
    if(!gain){gain=this.context.createGain();gain.gain.value=0;connect.call(gain,destination);gains.set(this.context,gain);}
    evidence.routed++;
    const result=connect.call(this,gain,...args);
    return result===gain?destination:result;
   }
   return connect.call(this,destination,...args);
  };
 }
 if(typeof HTMLMediaElement!=='undefined'){
  const play=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(...args){this.muted=true;evidence.mediaPlays++;return play.apply(this,args);};
 }
}
