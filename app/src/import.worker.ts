/// <reference lib="webworker" />
import {buildBundle,validateBundle} from './bundle';
import {activeGame,createGameSink,opfsRoot,cleanupInterruptedGames} from './storage';
import {displayConfig,fetchFontAssets,normalizeTextQuality,normalizeTextShadow} from './display-profile';
import {migrateDisplayBundle,writeDisplayBundle} from './display-migration';
declare const self:DedicatedWorkerGlobalScope;
self.onmessage=async({data})=>{
  const run=async()=>{
    let sink:Awaited<ReturnType<typeof createGameSink>>|undefined;
    let result:Record<string,unknown>={};
    const tempName='import-'+crypto.randomUUID()+'.tmp',root=await opfsRoot();
    const progress=(text:string)=>self.postMessage({progress:text});
    try{
      await cleanupInterruptedGames();
      const quality=normalizeTextQuality(data.quality),shadow=normalizeTextShadow(data.shadow),loadAssets=()=>fetchFontAssets(data.base);
      if(data.migrate){
        const game=await activeGame();
        const record=game?await migrateDisplayBundle(game,quality,loadAssets,progress,shadow):null;
        result={done:record??true,changed:!!record&&record.name!==game?.name};
      }else{
      const assets=await loadAssets();
      sink=await createGameSink(data.bundle?.name??data.original?.name??'사용자 게임');
      if(data.bundle){
        progress('웹용 묶음 확인 중');const reader=await validateBundle(data.bundle),entry=reader.entries.find(e=>e.name==='mkxp.json')!;
        if(entry.size>1048576)throw Error('게임 설정 파일이 너무 큽니다.');
        const original=JSON.parse(new TextDecoder().decode(await reader.read(entry)));
        if(!original||typeof original!=='object'||Array.isArray(original))throw Error('게임 설정 형식 오류');
        await writeDisplayBundle(reader,displayConfig(original,quality,shadow),assets,sink.write,progress);
      }else{
        await buildBundle(data.original,data.patch,data.password,sink.write,progress,assets,root?async(reader,entry,password)=>{
          const f=await root.getFileHandle(tempName,{create:true}),w=await f.createWritable();
          try{await reader.readTo(entry,async b=>{await w.write(b as FileSystemWriteChunkType);},password);await w.close();return f.getFile();}
          catch(e){await w.abort().catch(()=>{});throw e;}
        }:undefined,quality,shadow);
      }
      result={done:await sink.commit(),changed:true};
      }
    }catch(e){await sink?.abort();result={error:e instanceof Error?e.message:String(e)};}
    finally{data.password='';await root?.removeEntry(tempName).catch(()=>{});}
    return result;
  };
  // 여러 탭의 가져오기/이전이 active를 서로 덮지 않도록 직렬화한다.
  try{self.postMessage(navigator.locks?await navigator.locks.request('dbzrpg-game-write',run):await run());}
  catch(e){self.postMessage({error:e instanceof Error?e.message:String(e)});}
};
