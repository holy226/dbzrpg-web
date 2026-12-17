import {expect,it,vi} from 'vitest';
import {GameRunner} from './runner';
it('WasmFS 디렉터리 mode로 중첩된 준비 표식을 찾는다',()=>{
  const r=new GameRunner(),written:string[]=[];
  r.instance={getEmscriptenFS:()=>({readdir:(p:string)=>p.endsWith('/game')?['.web-title-ready']:['.','..','game','Save1.rvdata'],stat:(p:string)=>({mode:p.endsWith('/game')?0x41ff:0x81b6}),open:(p:string)=>{written.push(p);return {};},write(){},close(){}}),getEmscripten:()=>({Module:{resumeMainLoop(){}}})} as any;
  vi.useFakeTimers();r.returnToTitle();r.pause();vi.useRealTimers();expect(written).toEqual(['/nostalgist/persistent/saves/mkxp-z/game/.web-title-return']);
});
it('패치 준비 표식이 없으면 실행을 재개하지 않는다',()=>{
  const r=new GameRunner(),resume=vi.fn();r.instance={getEmscriptenFS:()=>({readdir:()=>[]}),getEmscripten:()=>({Module:{resumeMainLoop:resume}})} as any;
  expect(()=>r.returnToTitle()).toThrow('패치가 준비되지');expect(resume).not.toHaveBeenCalled();
});
