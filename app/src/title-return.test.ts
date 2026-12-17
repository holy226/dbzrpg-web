import {afterEach,expect,it,vi} from 'vitest';
import {GameRunner} from './runner';
import {confirmTitleReturn} from './title-return';
import {webPatches,displayConfig} from './display-profile';
vi.mock('./audio',()=>({trackAudio(){},wakeAudio:async()=>{}}));
afterEach(()=>vi.useRealTimers());
it('타이틀 복귀는 전용 임시 파일만 기록한 후 재개한다',()=>{
  vi.useFakeTimers();const events:unknown[]=[];const r=new GameRunner();
  r.instance={getEmscriptenFS:()=>({readdir:()=>['.web-title-ready'],open:(p:string,m:string)=>{events.push(['open',p,m]);return {fd:7};},write:(f:any,b:Uint8Array,o:number,n:number,p:number)=>events.push(['write',f.fd,Array.from(b),o,n,p]),close:(f:any)=>events.push(['close',f.fd])}),getEmscripten:()=>({Module:{resumeMainLoop:()=>events.push('resume')}})} as any;
  r.returnToTitle();r.pause();expect(events).toEqual([['open','/nostalgist/persistent/saves/mkxp-z/.web-title-return','w'],['write',7,[1],0,1,0],['close',7],'resume']);
});
it('세이브 복원 중에는 복귀 신호를 기록하지 않는다',async()=>{
  const r=new GameRunner();await r.prepareRestore();expect(()=>r.returnToTitle()).toThrow('세이브 복원');
});
it('확인 취소는 메뉴와 게임을 그대로 둔다',()=>{
  const actions:string[]=[];expect(confirmTitleReturn(()=>false,()=>actions.push('return'))).toBe(false);expect(actions).toEqual([]);
});
it('확인 문구를 보여 준 뒤 승인 시에만 실행한다',()=>{
  const actions:string[]=[];expect(confirmTitleReturn(text=>{actions.push(text);return true;},()=>actions.push('return'))).toBe(true);
  expect(actions).toEqual(['저장하지 않은 진행은 사라집니다. 타이틀로 돌아갈까요?','return']);
});
it('복귀 패치를 번들과 preload 목록에 등록한다',()=>{
  expect(webPatches(false)['Web/title_return.rb']).toContain('class Request < Exception');
  expect(displayConfig({},'high').preloadScript).toContain('Web/title_return.rb');
});
