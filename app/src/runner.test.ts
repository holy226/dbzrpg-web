import {it,expect,vi,afterEach} from 'vitest';
const disk=vi.hoisted(()=>({text:'',write:vi.fn()}));
vi.mock('./storage',async importOriginal=>({...await importOriginal<typeof import('./storage')>(),restoreSaves:async(files:Record<string,Blob>)=>{for(const b of Object.values(files))disk.text=await b.text();await disk.write();}}));
import {GameRunner} from './runner';
function fixture(){const runner=new GameRunner();(runner as any).fallback=true;
  runner.instance={pause(){},resume(){},getEmscripten:()=>({Module:{pauseMainLoop(){},resumeMainLoop(){}}}),getEmscriptenFS:()=>({readdir:(p:string)=>p.endsWith('/saves')?['mkxp-z']:['Save1.rvdata'],isDir:(m:number)=>m===1,stat:(p:string)=>({mode:p.endsWith('mkxp-z')?1:0}),readFile:()=>new TextEncoder().encode('old-runtime-save')})}as any;
  return runner;
}
afterEach(()=>{vi.useRealTimers();disk.write.mockReset();});
it('백업 복원 준비 뒤에는 이전 실행기 세이브를 다시 쓰지 않는다',async()=>{
  vi.useFakeTimers();const r=fixture();r.resume();await r.flush();await r.prepareRestore();disk.text='restored-backup';await r.flush();await vi.advanceTimersByTimeAsync(6000);expect(disk.text).toBe('restored-backup');
});
it('복원 준비는 진행 중인 세이브 쓰기가 끝날 때까지 기다린다',async()=>{
  const r=fixture();let finish!:()=>void;disk.write.mockImplementationOnce(()=>new Promise<void>(resolve=>{finish=resolve;}));
  const write=r.flush();await vi.waitFor(()=>expect(finish).toBeTypeOf('function'));let ready=false;const prepare=r.prepareRestore().then(()=>{ready=true;});await Promise.resolve();expect(ready).toBe(false);finish();await write;await prepare;expect(ready).toBe(true);
});
it('일시정지 동안은 시작 멈춤 감시를 쉬고 재개하면 다시 센다',async()=>{
  vi.useFakeTimers();const {diagnostics}=await import('./diagnostics');const r=fixture();diagnostics.begin();diagnostics.started();
  diagnostics.runner('print','[OPFS] Mount OPFS at /nostalgist/persistent');r.pause();vi.advanceTimersByTime(60000);expect(diagnostics.watch.stalled()).toBe(false);
  r.resume();vi.advanceTimersByTime(20001);expect(diagnostics.watch.stalled()).toBe(true);diagnostics.watch.stop();
});
