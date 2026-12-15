import {checkSyncAccess} from './opfs-access';
void (async()=>{
  try{postMessage(await checkSyncAccess(await navigator.storage.getDirectory()));}
  catch(e){postMessage({ok:false,reason:'getDirectory 실패: '+String(e)});}
})();
