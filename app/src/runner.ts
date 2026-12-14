import { Nostalgist } from 'nostalgist';
import {trackAudio,wakeAudio}from './audio';
import { type GameRecord, directory, gameBlob, opfsRoot, listSaves, restoreSaves, savePath } from './storage';
const MOUNT='/nostalgist/persistent';
export class GameRunner {
  instance?:Nostalgist;
  private fallback=false;
  private timer?:ReturnType<typeof setInterval>;
  private restoring=false;
  private flushQueue:Promise<void>=Promise.resolve();
  async start(record:GameRecord,canvas:HTMLCanvasElement){
    trackAudio();
    const root=await opfsRoot(),useOpfs=record.backend==='opfs'&&!!root;this.fallback=!useOpfs;
    if(!crossOriginIsolated)throw Error('오프라인 준비 후 페이지를 다시 열어 주세요. 격리 실행 환경이 필요합니다.');
    if(useOpfs)for(const p of ['saves/mkxp-z','states/mkxp-z','system/mkxp-z'])await directory(root!,p);
    const base=new URL(import.meta.env.BASE_URL,location.href);
    this.instance=await Nostalgist.prepare({
      core:{name:'mkxp-z',js:new URL('runner/mkxp-z_libretro.js',base).href,wasm:new URL('runner/mkxp-z_libretro.wasm',base).href},
      rom:useOpfs?undefined:{fileName:'dbzrpg.mkxpz',fileContent:await gameBlob(record)},element:canvas,size:{width:640,height:480},
      emscriptenModule:{noExitRuntime:true,preRun:[(module:any)=>{if(useOpfs)module.ENV.OPFS_MOUNT=MOUNT;}],print:(s:string)=>console.log(s),printErr:(s:string)=>console.warn(s)},
      retroarchConfig:{savefile_directory:MOUNT+'/saves/mkxp-z',savestate_directory:MOUNT+'/states/mkxp-z',system_directory:useOpfs?MOUNT+'/system/mkxp-z':'/home/web_user/retroarch/userdata/system',log_verbosity:true,libretro_log_level:1,frontend_log_level:1,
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
    await this.instance.start();
    this.scheduleFlush();
  }
  input(button:string,down:boolean){if(!this.instance)return;(down?this.instance.pressDown:this.instance.pressUp).call(this.instance,button);}
  async unlockAudio(){if(typeof window!=='undefined')await wakeAudio();}
  // 이 코어의 C 명령 직접 호출은 스레드 경계를 깨므로 JS 메인 루프를 멈춘다.
  pause(){clearInterval(this.timer);(this.instance?.getEmscripten().Module as any)?.pauseMainLoop?.();}
  resume(){if(this.restoring)return;(this.instance?.getEmscripten().Module as any)?.resumeMainLoop?.();this.scheduleFlush();void this.unlockAudio();}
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
