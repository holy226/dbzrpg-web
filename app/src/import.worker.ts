/// <reference lib="webworker" />
import { buildBundle, validateBundle } from './bundle';
import { createGameSink, opfsRoot } from './storage';
import { bytes } from './archive';
declare const self:DedicatedWorkerGlobalScope;
self.onmessage=async({data})=>{
  let sink:Awaited<ReturnType<typeof createGameSink>>|undefined;
  let result:Record<string,unknown>;
  const tempName='import-'+crypto.randomUUID()+'.tmp',root=await opfsRoot();
  try{
    sink=await createGameSink(data.bundle?.name??data.original?.name??'사용자 게임');
    const progress=(text:string)=>self.postMessage({progress:text});
    if(data.bundle){progress('웹용 묶음 확인 중');await validateBundle(data.bundle);for(let p=0;p<data.bundle.size;p+=1048576){await sink.write(await bytes(data.bundle,p,p+1048576));progress(`게임 저장 중 ${Math.round(100*Math.min(p+1048576,data.bundle.size)/data.bundle.size)}%`);}}
    else{const base=data.base;const [font,license]=await Promise.all([fetch(base+'fonts/Galmuri11.ttf').then(r=>{if(!r.ok)throw Error('글꼴 읽기 실패');return r.blob();}),fetch(base+'licenses/OFL-Galmuri.txt').then(r=>r.blob())]);await buildBundle(data.original,data.patch,data.password,sink.write,progress,{font,license},root?async(reader,entry,password)=>{const f=await root.getFileHandle(tempName,{create:true}),w=await f.createWritable();try{await reader.readTo(entry,async b=>{await w.write(b as FileSystemWriteChunkType);},password);await w.close();return f.getFile();}catch(e){await w.abort().catch(()=>{});throw e;}}:undefined);data.password='';}
    const record=await sink.commit();result={done:record};
  }catch(e){await sink?.abort();result={error:e instanceof Error?e.message:String(e)};}finally{data.password='';await root?.removeEntry(tempName).catch(()=>{});}
  self.postMessage(result);
};
