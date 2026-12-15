import {afterEach,beforeEach,expect,it,vi} from 'vitest';
const state=vi.hoisted(()=>({name:'old.mkxpz',fail:false,messages:[] as any[]}));
vi.mock('./storage',()=>({
 activeGame:async()=>({name:'old.mkxpz'}),opfsRoot:async()=>null,cleanupInterruptedGames:async()=>{},
 createGameSink:async()=>({write:async()=>{},commit:async()=>({name:'new.mkxpz'}),abort:async()=>{}}),
}));
vi.mock('./bundle',()=>({buildBundle:async()=>{},validateBundle:async()=>{}}));
vi.mock('./display-profile',()=>({normalizeTextQuality:()=> 'high',normalizeTextShadow:()=>false,fetchFontAssets:async()=>({}),displayConfig:()=>({})}));
vi.mock('./display-migration',()=>({migrateDisplayBundle:async()=>{if(state.fail)throw Error('용량 부족');return {name:state.name};},writeDisplayBundle:async()=>{}}));
let worker:{onmessage:(event:any)=>Promise<void>;postMessage:(data:any)=>void};
beforeEach(async()=>{
 state.name='old.mkxpz';state.fail=false;state.messages=[];
 worker={onmessage:async()=>{},postMessage:data=>state.messages.push(data)};
 vi.stubGlobal('self',worker);vi.stubGlobal('navigator',{});
 vi.resetModules();await import('./import.worker');
});
afterEach(()=>vi.unstubAllGlobals());
it('최신 번들 검사만 하면 changed가 거짓이므로 재시작 반복을 일으키지 않는다',async()=>{
 await worker.onmessage({data:{migrate:true}});
 expect(state.messages.at(-1)).toEqual({done:{name:'old.mkxpz'},changed:false});
});
it('자동 이전이 새 active를 저장한 경우에만 changed가 참이다',async()=>{
 state.name='new.mkxpz';await worker.onmessage({data:{migrate:true}});
 expect(state.messages.at(-1)).toEqual({done:{name:'new.mkxpz'},changed:true});
});
it('가져오기 성공은 새 문서가 필요한 완료로 전달한다',async()=>{
 await worker.onmessage({data:{original:{name:'game.zip'}}});
 expect(state.messages.at(-1)).toEqual({done:{name:'new.mkxpz'},changed:true});
});
it('이전 실패는 변경 완료로 전달하지 않는다',async()=>{
 state.fail=true;await worker.onmessage({data:{migrate:true}});
 expect(state.messages.at(-1)).toEqual({error:'용량 부족'});
});
