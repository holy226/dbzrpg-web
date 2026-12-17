type UpdateOptions = {
  serviceWorker:ServiceWorkerContainer;
  page:Document;
  version:string;
  label?:string;
  builtAt:number;
  history?:Pick<Storage,'getItem'|'setItem'|'removeItem'>;
  isPlaying:()=>boolean;
  isIsolated:()=>boolean;
  reload:()=>void;
  notify:()=>void;
  message:(text:string)=>void;
  confirm:(text:string)=>boolean;
  log:(error:unknown)=>void;
};

type WorkerBuild={version:string;builtAt:number};
function workerVersion(worker:ServiceWorker):Promise<WorkerBuild|undefined> {
  return new Promise(resolve=>{
    const channel=new MessageChannel();
    const finish=(version?:WorkerBuild)=>{clearTimeout(timer);channel.port1.close();channel.port2.close();resolve(version);};
    const timer=setTimeout(()=>finish(),2000);
    channel.port1.onmessage=event=>finish(typeof event.data?.version==='string'?{version:event.data.version,builtAt:Number(event.data.builtAt)||0}:undefined);
    try { worker.postMessage({type:'GET_VERSION'},[channel.port2]); } catch { finish(); }
  });
}

function deadline<T>(promise:Promise<T>,ms:number):Promise<T> {
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('갱신 시간 초과')),ms);
    promise.then(value=>{clearTimeout(timer);resolve(value);},error=>{clearTimeout(timer);reject(error);});
  });
}

function activated(worker:ServiceWorker):Promise<void> {
  return new Promise((resolve,reject)=>{
    const finish=(error?:Error)=>{clearTimeout(timer);worker.removeEventListener('statechange',changed);error?reject(error):resolve();};
    const changed=()=>{if(worker.state==='activated')finish();else if(worker.state==='redundant')finish(Error('새 판 설치 실패'));};
    const timer=setTimeout(()=>finish(Error('새 판 설치 시간 초과')),120000);
    worker.addEventListener('statechange',changed);changed();
  });
}

export function createAppUpdater(options:UpdateOptions) {
  const {serviceWorker:sw,page}=options;
  let registration:ServiceWorkerRegistration|undefined;
  let pending=false,reloading=false,checking=false,targetVersion=options.version;
  const historyKey='dbzrpg-update-reload';
  const reload=(requested=false)=>{
    if(reloading)return;
    const pair=JSON.stringify([options.version,targetVersion]);
    try {
      if(!requested&&options.history?.getItem(historyKey)===pair){options.notify();return;}
      options.history?.setItem(historyKey,pair);
    }catch(error){options.log(error);}
    reloading=true;options.reload();
  };
  const present=()=>{
    if(!pending||reloading)return;
    if(options.isPlaying())options.notify();
    else if(!checking)reload();
  };
  const inspect=async(changed=false)=>{
    const worker=sw.controller;if(!worker)return;
    const version=await workerVersion(worker);
    if(sw.controller!==worker)return;
    // 새 HTML을 먼저 받은 순간에는 아직 구 워커가 제어할 수 있다.
    if(registration?.installing||registration?.waiting)return;
    const newer=version&&version.version!==options.version&&(changed||version.builtAt>options.builtAt);
    if(newer||!options.isIsolated()){pending=true;targetVersion=version?.version??options.version;present();}
    else if(version?.version===options.version){
      try{options.history?.removeItem(historyKey);}catch(error){options.log(error);}
    }
  };
  const background=async()=>{
    present();if(!registration||checking)return;
    try {await deadline(registration.update(),15000);await inspect();}catch(error){options.log(error);}
  };
  // 최초 설치 이벤트도 놓치지 않도록 register보다 먼저 구독한다.
  sw.addEventListener('controllerchange',()=>{void inspect(true).catch(options.log);});
  page.addEventListener('visibilitychange',()=>{if(page.visibilityState==='visible')void background();});
  const apply=()=>{
    if(!pending||reloading)return;
    if(options.isPlaying()&&!options.confirm('저장 안 한 진행은 사라집니다 — 계속?'))return;
    reload(true);
  };
  return {
    async start(base:string) {
      registration=await sw.register(base+'sw.js',{scope:base,updateViaCache:'none'});
      void background();
      return registration;
    },
    async check() {
      if(checking||reloading)return;
      checking=true;options.message('새 판을 찾는 중…');
      try {
        if(!registration)throw Error('서비스워커 준비 중');
        try {await deadline(registration.update(),15000);}
        catch(error){options.log(error);options.message('서버에 닿지 않습니다');return;}
        const incoming=registration.installing??registration.waiting;
        if(incoming){options.message('새 판을 받는 중…');await activated(incoming);}
        const active=registration.active;
        const version=active?await workerVersion(active):undefined;
        if(!version)throw Error('새 판 응답 없음');
        if(version.version!==options.version){pending=true;targetVersion=version.version;options.message('새 판이 준비됐습니다. 저장한 뒤 다시 시작해 주세요.');options.notify();apply();}
        else options.message(`이미 최신 판입니다 (${options.label??options.version})`);
      }catch(error){options.log(error);options.message('새 판을 받지 못했습니다. 다시 시도해 주세요.');}
      finally{checking=false;}
    },
    apply,
  };
}
