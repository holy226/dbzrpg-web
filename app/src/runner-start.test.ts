import {afterEach,expect,it,vi} from 'vitest';
const env=vi.hoisted(()=>({ok:false,options:null as any,files:{} as Record<string,Uint8Array>}));
vi.mock('./audio',()=>({trackAudio(){},wakeAudio:async()=>{}}));
vi.mock('./capabilities',async original=>({...await original<typeof import('./capabilities')>(),probeSyncAccess:async()=>({ok:env.ok,reason:'동기 접근 검사 결과'})}));
vi.mock('./storage',()=>({opfsRoot:async()=>({}),directory:async()=>({}),gameBlob:async()=>new Blob(['game']),listSaves:async()=>({'saves/mkxp-z/Save1.rvdata':new Blob(['saved'])}),restoreSaves:async()=>{},savePath:()=>true}));
vi.mock('nostalgist',()=>({Nostalgist:{prepare:async(options:any)=>{env.options=options;return {getEmscripten:()=>({Module:{}}),getEmscriptenFS:()=>({mkdirTree(){},writeFile:(p:string,b:Uint8Array)=>{env.files[p]=b;}}),start:async()=>{}};}}}));
import {GameRunner} from './runner';
import {diagnostics} from './diagnostics';
afterEach(()=>{vi.unstubAllGlobals();vi.useRealTimers();});
it('OPFS 동기 접근 실패 때 메모리로 게임과 기존 세이브를 읽고 마운트를 요청하지 않는다',async()=>{
  vi.useFakeTimers();vi.stubGlobal('crossOriginIsolated',true);vi.stubGlobal('location',{href:'http://localhost/'});env.ok=false;
  const runner=new GameRunner();await runner.start({backend:'opfs',name:'game.mkxpz',size:4,label:'게임'},new EventTarget() as HTMLCanvasElement);
  expect(await env.options.rom.fileContent.text()).toBe('game');expect(new TextDecoder().decode(env.files['/nostalgist/persistent/saves/mkxp-z/Save1.rvdata'])).toBe('saved');
  const module={ENV:{} as any};env.options.emscriptenModule.preRun[0](module);expect(module.ENV.OPFS_MOUNT).toBeUndefined();runner.pause();
});
it('공유 메모리 미지원은 무한 검은 화면 대신 진단 오류가 된다',async()=>{
  vi.useFakeTimers();vi.stubGlobal('crossOriginIsolated',true);vi.stubGlobal('SharedArrayBuffer',undefined);
  const runner=new GameRunner();await expect(runner.start({backend:'opfs',name:'game',size:4,label:''},new EventTarget() as HTMLCanvasElement)).rejects.toThrow('SharedArrayBuffer');expect(diagnostics.notice).toContain('SharedArrayBuffer');
});
