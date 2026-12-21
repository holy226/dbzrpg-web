import {afterEach,expect,it,vi} from 'vitest';
const env=vi.hoisted(()=>({ok:false,options:null as any,files:{} as Record<string,Uint8Array>}));
vi.mock('./audio',()=>({trackAudio(){},wakeAudio:async()=>{}}));
vi.mock('./capabilities',async original=>({...await original<typeof import('./capabilities')>(),probeSyncAccess:async()=>({ok:env.ok,reason:'동기 접근 검사 결과'})}));
vi.mock('./storage',()=>({opfsRoot:async()=>({}),directory:async()=>({}),gameBlob:async()=>new Blob(['game']),listSaves:async()=>({'saves/mkxp-z/Save1.rvdata':new Blob(['saved'])}),restoreSaves:async()=>{},savePath:()=>true}));
vi.mock('nostalgist',()=>({Nostalgist:{prepare:async(options:any)=>{env.options=options;return {getEmscripten:()=>({Module:{}}),getEmscriptenFS:()=>({mkdirTree(){},writeFile:(p:string,b:Uint8Array)=>{env.files[p]=b;}}),start:async()=>{}};}}}));
import {GameRunner} from './runner';
import {diagnostics} from './diagnostics';
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();vi.useRealTimers();});
it('OPFS 동기 접근 실패 때 메모리로 게임과 기존 세이브를 읽고 마운트를 요청하지 않는다',async()=>{
  vi.useFakeTimers();vi.stubGlobal('crossOriginIsolated',true);vi.stubGlobal('location',{href:'http://localhost/'});env.ok=false;
  const runner=new GameRunner();await runner.start({backend:'opfs',name:'game.mkxpz',size:4,label:'게임'},new EventTarget() as HTMLCanvasElement);
  expect(runner.engineTouched).toBe(true);expect(await env.options.rom.fileContent.text()).toBe('game');expect(new TextDecoder().decode(env.files['/nostalgist/persistent/saves/mkxp-z/Save1.rvdata'])).toBe('saved');
  const module={ENV:{} as any};env.options.emscriptenModule.preRun[0](module);expect(module.ENV.OPFS_MOUNT).toBeUndefined();runner.pause();
});
it('공유 메모리 미지원은 무한 검은 화면 대신 진단 오류가 된다',async()=>{
  vi.useFakeTimers();vi.stubGlobal('crossOriginIsolated',true);vi.stubGlobal('SharedArrayBuffer',undefined);
  const runner=new GameRunner();await expect(runner.start({backend:'opfs',name:'game',size:4,label:''},new EventTarget() as HTMLCanvasElement)).rejects.toThrow('SharedArrayBuffer');expect(runner.engineTouched).toBe(false);expect(diagnostics.notice).toContain('SharedArrayBuffer');
});
it.each([{quality:undefined,width:1280,height:960},{quality:'basic' as const,width:640,height:480}])('글자 품질 $quality의 내부 해상도를 실행기에 전달한다',async({quality,width,height})=>{
  vi.useFakeTimers();vi.stubGlobal('crossOriginIsolated',true);vi.stubGlobal('location',{href:'http://localhost/'});env.ok=false;
  const runner=new GameRunner();await runner.start({backend:'opfs',name:'game.mkxpz',size:4,label:'게임'},new EventTarget() as HTMLCanvasElement,quality);
  expect(env.options.size).toEqual({width,height});
  expect(env.options.emscriptenModule).toMatchObject({webCanvasWidth:width,webCanvasHeight:height});
  runner.pause();
});
it.each([{version:'phase8-check',name:'mkxp-z_libretro.phase8-check.js'},{version:undefined,name:'mkxp-z_libretro.js'}])('페이지 판별 실행기를 요청하고 개발 실행은 원래 파일을 사용한다',async({version,name})=>{
  vi.useFakeTimers();vi.stubGlobal('crossOriginIsolated',true);vi.stubGlobal('location',{href:'http://localhost/'});vi.stubEnv('VITE_APP_BUILD_VERSION',version);env.ok=false;
  const runner=new GameRunner();await runner.start({backend:'opfs',name:'game.mkxpz',size:4,label:'게임'},new EventTarget() as HTMLCanvasElement);
  expect(env.options.core.js).toBe('http://localhost/runner/'+name);
  expect(env.options.core.wasm).toBe('http://localhost/runner/mkxp-z_libretro.wasm');
  runner.pause();
});
