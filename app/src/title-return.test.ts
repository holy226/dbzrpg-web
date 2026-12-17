import {expect,it,vi} from 'vitest';
import {confirmTitleReturn,markSkipOpening,requestTitleReturn,takeTitleReturn,TITLE_RETURN_KEY} from './title-return';
import {webPatches,displayConfig} from './display-profile';
import {GameRunner} from './runner';
vi.mock('./audio',()=>({trackAudio(){},wakeAudio:async()=>{}}));
const memory=()=>{const m=new Map<string,string>();return {getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v);},removeItem:(k:string)=>{m.delete(k);},m};};
it('확인 취소는 메뉴와 게임을 그대로 둔다',()=>{
  const actions:string[]=[];expect(confirmTitleReturn(()=>false,()=>actions.push('return'))).toBe(false);expect(actions).toEqual([]);
});
it('확인 문구를 보여 준 뒤 승인 시에만 실행한다',()=>{
  const actions:string[]=[];expect(confirmTitleReturn(text=>{actions.push(text);return true;},()=>actions.push('return'))).toBe(true);
  expect(actions).toEqual(['저장하지 않은 진행은 사라집니다. 타이틀로 돌아갈까요?','return']);
});
it('복귀는 게임 내부 초기화 없이 표식을 남기고 세이브를 보관한 뒤 페이지를 다시 연다',async()=>{
  const s=memory(),events:string[]=[];
  await requestTitleReturn(s,async()=>{events.push('flush');},()=>events.push('reload'));
  expect(s.m.get(TITLE_RETURN_KEY)).toBe('1');expect(events).toEqual(['flush','reload']);
});
it('세이브 보관이 실패하거나 멈춰도 페이지는 다시 연다',async()=>{
  const s=memory(),reload=vi.fn();
  await requestTitleReturn(s,async()=>{throw Error('x');},reload);expect(reload).toHaveBeenCalledTimes(1);
  vi.useFakeTimers();const stuck=requestTitleReturn(s,()=>new Promise(()=>{}),reload,3000);await vi.advanceTimersByTimeAsync(3000);await stuck;vi.useRealTimers();
  expect(reload).toHaveBeenCalledTimes(2);
});
it('복귀 표식은 한 번만 읽힌다',()=>{
  const s=memory();expect(takeTitleReturn(s)).toBe(false);s.setItem(TITLE_RETURN_KEY,'1');expect(takeTitleReturn(s)).toBe(true);expect(takeTitleReturn(s)).toBe(false);
});
it('복귀 패치는 오프닝 건너뛰기만 하고 게임 루프를 건드리지 않는다',()=>{
  const source=webPatches(false)['Web/title_return.rb'];
  expect(source).toContain('.web-title-skip');expect(source).not.toContain('Graphics');expect(source).not.toContain('ObjectSpace');
  expect(displayConfig({},'high').preloadScript).toContain('Web/title_return.rb');
});
it('준비 표식이 있는 폴더에만 건너뛰기 표식을 쓴다',async()=>{
  const written:string[]=[];
  const dir=(path:string,files:string[],dirs:Record<string,any>):any=>({kind:'directory',async *entries(){for(const f of files)yield [f,{kind:'file'}];for(const [n,d] of Object.entries(dirs))yield [n,d];},
    async getFileHandle(n:string){return {async createWritable(){return {async write(b:Uint8Array){written.push(path+'/'+n+':'+Array.from(b));},async close(){}};}};},
    async getDirectoryHandle(n:string){return dirs[n];}});
  const game=dir('saves/a/game',['Save1.rvdata','.web-title-ready'],{});
  const root=dir('',[],{saves:dir('saves',['x'],{a:dir('saves/a',['WebSettings.ini'],{game})})});
  expect(await markSkipOpening(root)).toBe(true);expect(written).toEqual(['saves/a/game/.web-title-skip:1']);
});
it('다시 열기 전 실행기를 종료하고 참조를 버린다',()=>{
  const r=new GameRunner(),exit=vi.fn();r.instance={exit} as any;
  r.shutdown();expect(exit).toHaveBeenCalledWith({removeCanvas:false});expect(r.instance).toBeUndefined();
  r.instance={exit:()=>{throw Error('x');}} as any;expect(()=>r.shutdown()).not.toThrow();expect(r.instance).toBeUndefined();
});
