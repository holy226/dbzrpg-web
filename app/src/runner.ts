import { Nostalgist } from 'nostalgist';
import {trackAudio,wakeAudio}from './audio';
import {diagnostics} from './diagnostics';
import {canMountOpfs,probeSyncAccess} from './capabilities';
import {renderSize,type TextQuality} from './display-profile';
import { type GameRecord, directory, gameBlob, opfsRoot, listSaves, restoreSaves, savePath } from './storage';
const MOUNT='/nostalgist/persistent';
export class GameRunner {
  instance?:Nostalgist;
  private fallback=false;
  private timer?:ReturnType<typeof setInterval>;
  private restoring=false;
  private flushQueue:Promise<void>=Promise.resolve();
  async start(record:GameRecord,canvas:HTMLCanvasElement,quality:TextQuality='high'){
    diagnostics.begin();
    try{
    trackAudio();
    const root=await opfsRoot(),probe=await probeSyncAccess(),useOpfs=canMountOpfs(record.backend,!!root,probe);this.fallback=!useOpfs;
    diagnostics.log('실행 환경',{backend:record.backend,useOpfs,gameBytes:record.size,crossOriginIsolated:globalThis.crossOriginIsolated,SharedArrayBuffer:typeof SharedArrayBuffer,wasmInitialMiB:128,wasmMaximumMiB:2048});
    if(!crossOriginIsolated)throw Error('오프라인 준비 후 페이지를 다시 열어 주세요. 격리 실행 환경이 필요합니다.');
    if(typeof SharedArrayBuffer==='undefined')throw Error('SharedArrayBuffer가 없어 공유 메모리 실행기를 시작할 수 없습니다.');
    if(!useOpfs)diagnostics.log('메모리 대체',probe.reason,'게임 전체를 메모리로 읽습니다. 아이폰 메모리 부족으로 종료될 수 있습니다.');
    canvas.addEventListener('webglcontextcreationerror',e=>diagnostics.fail('WebGL 생성 실패: '+(e as WebGLContextEvent).statusMessage));
    canvas.addEventListener('webglcontextlost',()=>diagnostics.fail('WebGL 컨텍스트를 잃었습니다. 페이지를 다시 열어 주세요.'));
    if(useOpfs)for(const p of ['saves/mkxp-z','states/mkxp-z','system/mkxp-z'])await directory(root!,p);
    const base=new URL(import.meta.env.BASE_URL,location.href);
    const size=renderSize(quality);
    const version=import.meta.env.VITE_APP_BUILD_VERSION;
    const runnerScript=version?`runner/mkxp-z_libretro.${version}.js`:'runner/mkxp-z_libretro.js';
    diagnostics.stage(useOpfs?'실행기 받는 중 · OPFS 직접 실행…':'게임을 메모리로 읽는 중…');
    const rom=useOpfs?undefined:{fileName:'dbzrpg.mkxpz',fileContent:await gameBlob(record)};
    diagnostics.stage('실행기 받는 중 · WASM/워커 초기화 대기…');
    this.instance=await Nostalgist.prepare({
      core:{name:'mkxp-z',js:new URL(runnerScript,base).href,wasm:new URL('runner/mkxp-z_libretro.wasm',base).href},
      rom,element:canvas,size,
      emscriptenModule:{webCanvasWidth:size.width,webCanvasHeight:size.height,noExitRuntime:true,preRun:[(module:any)=>{diagnostics.stage('실행기 초기화 중 · 파일 시스템 준비…');if(useOpfs)module.ENV.OPFS_MOUNT=MOUNT;}],
        print:(...s:unknown[])=>diagnostics.runner('print',...s),printErr:(...s:unknown[])=>diagnostics.runner('printErr',...s),
        onAbort:(reason:unknown)=>diagnostics.fail(reason),onExit:(code:number)=>diagnostics.fail('실행기가 종료되었습니다: '+code),
        onRuntimeInitialized:()=>diagnostics.stage('WASM 초기화 완료 · 게임 파일 준비 중…'),
        setStatus:(s:string)=>{if(s)diagnostics.stage('실행기: '+s);}},
      retroarchConfig:{video_smooth:false,video_scale_integer:false,savefile_directory:MOUNT+'/saves/mkxp-z',savestate_directory:MOUNT+'/states/mkxp-z',system_directory:useOpfs?MOUNT+'/system/mkxp-z':'/home/web_user/retroarch/userdata/system',log_verbosity:true,libretro_log_level:1,frontend_log_level:1,
        input_player1_a:'z',input_player1_b:'x',input_player1_x:'shift',input_player1_y:'a',input_player1_l3:'s',input_player1_r3:'d',input_player1_l:'q',input_player1_r:'w',input_player1_l2:'ctrl',input_player1_r2:'rshift',input_player1_start:'alt',input_player1_joypad_index:0,
        ...Object.fromEntries(['a','b','x','y','l','r','l2','r2','l3','r3','start','select','up','down','left','right'].flatMap(b=>[[`input_player1_${b}_btn`,'nul'],[`input_player1_${b}_axis`,'nul']])),
        input_menu_toggle:'f1',input_toggle_fast_forward:'nul',input_hold_fast_forward:'nul'},
      retroarchCoreConfig:{'mkxp-z_saveStateSize':'256'}
    } as any);
    
    if(useOpfs){const m=this.instance.getEmscripten().Module;m.arguments=[...(m.arguments??[]),MOUNT+'/'+record.name];}
    else {
      const fs=this.instance.getEmscriptenFS();fs.mkdirTree(MOUNT+'/saves/mkxp-z');
      for(const [p,b]of Object.entries(await listSaves())){const target=MOUNT+'/'+p;fs.mkdirTree(target.slice(0,target.lastIndexOf('/')));fs.writeFile(target,new Uint8Array(await b.arrayBuffer()));}
    }
    diagnostics.stage('게임 시작 중 · OPFS 마운트/그래픽/오디오 초기화…');
    await this.instance.start();
    diagnostics.started();
    this.scheduleFlush();
    }catch(e){diagnostics.fail(e);throw e;}
  }
  input(button:string,down:boolean){if(!this.instance)return;if(down)void this.unlockAudio();(down?this.instance.pressDown:this.instance.pressUp).call(this.instance,button);}
  returnToTitle(){
    if(this.restoring)throw Error('세이브 복원 중에는 타이틀로 돌아갈 수 없습니다. 다시 열어 주세요.');
    if(!this.instance)throw Error('게임 실행기가 준비되지 않았습니다.');
    // Ruby의 /Save는 PhysFS 가상 경로다. 준비 표식으로 실제 WasmFS 경로를 찾는다.
    const fs=this.instance.getEmscriptenFS();
    const find=(path:string):string|undefined=>{
      const names=fs.readdir(path);
      if(names.includes('.web-title-ready'))return path;
      for(const name of names){if(name==='.'||name==='..')continue;const child=path+'/'+name;if((fs.stat(child).mode&0xf000)===0x4000){const found=find(child);if(found)return found;}}
    };
    const path=find(MOUNT+'/saves/mkxp-z');
    if(!path)throw Error('타이틀 복귀 패치가 준비되지 않았습니다. 게임을 다시 열어 주세요.');
    // 이 WasmFS의 writeFile은 기존 파일 뒤에 붙인다. 위치 0을 지정해 반복 요청도 덮어쓴다.
    const stream=fs.open(path+'/.web-title-return','w');
    try{fs.write(stream,new Uint8Array([1]),0,1,0);}finally{fs.close(stream);}
    this.resume();
  }
  async unlockAudio(){if(typeof window!=='undefined')await wakeAudio();}
  // 이 코어의 C 명령 직접 호출은 스레드 경계를 깨므로 JS 메인 루프를 멈춘다.
  pause(){diagnostics.performance.pause();clearInterval(this.timer);(this.instance?.getEmscripten().Module as any)?.pauseMainLoop?.();}
  resume(){if(this.restoring)return;diagnostics.performance.resume();(this.instance?.getEmscripten().Module as any)?.resumeMainLoop?.();this.scheduleFlush();void this.unlockAudio();}
  private scheduleFlush(){clearInterval(this.timer);if(this.fallback&&!this.restoring)this.timer=setInterval(()=>{void this.flush().catch(e=>console.error('세이브 보관 실패',e));},3000);}
  async prepareRestore(){this.pause();const final=this.flush();this.restoring=true;await final;}
  cancelRestore(){this.restoring=false;}
  flush(){if(this.restoring)return this.flushQueue;const pending=this.flushQueue.then(()=>this.writeSaves());this.flushQueue=pending.catch(()=>{});return pending;}
  private async writeSaves(){
    if(!this.instance)return;
    const fs=this.instance.getEmscriptenFS();
    if(this.fallback){const saves:Record<string,Blob>={};const walk=(path:string)=>{for(const name of fs.readdir(path)){if(name==='.'||name==='..')continue;const p=path+'/'+name;if(fs.isDir(fs.stat(p).mode))walk(p);else if(savePath(p.slice(MOUNT.length+1)))saves[p.slice(MOUNT.length+1)]=new Blob([fs.readFile(p)]);}};walk(MOUNT+'/saves');await restoreSaves(saves);}
    // WasmFS OPFS는 Ruby File.close 시 직접 기록한다. MEMFS용 syncfs는 없다.
  }
}
