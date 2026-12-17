import {afterEach, expect, it, vi} from 'vitest';
import {createAppUpdater} from './app-update';

class Worker extends EventTarget {
  state: ServiceWorkerState = 'activated';
  constructor(public version = 'A',public builtAt=100) { super(); }
  postMessage(_message: unknown, ports: MessagePort[]) { ports[0].postMessage({version:this.version,builtAt:this.builtAt}); }
}

function fixture(isolated = true, history?:Pick<Storage,'getItem'|'setItem'|'removeItem'>, label?:string) {
  const active = new Worker();
  const registration = Object.assign(new EventTarget(), {
    active, installing:null as Worker|null, waiting:null as Worker|null,
    update:vi.fn(async()=>registration),
  });
  const sw = Object.assign(new EventTarget(), {
    controller:active as Worker|null,
    register:vi.fn(async()=>registration), ready:Promise.resolve(registration),
  });
  const page = Object.assign(new EventTarget(), {visibilityState:'visible'});
  let playing = false;
  const reload=vi.fn(), notify=vi.fn(), message=vi.fn(), confirm=vi.fn(()=>true), log=vi.fn();
  const updater=createAppUpdater({
    serviceWorker:sw as unknown as ServiceWorkerContainer,
    page:page as unknown as Document, version:'A', builtAt:100, isPlaying:()=>playing,
    isIsolated:()=>isolated, reload, notify, message, confirm, log,history,label,
  });
  const change=(version:string)=>{
    const worker=new Worker(version);registration.active=worker;sw.controller=worker;
    sw.dispatchEvent(new Event('controllerchange'));
  };
  return {updater,registration,sw,page,reload,notify,message,confirm,log,change,setPlaying:(value:boolean)=>{playing=value;}};
}
afterEach(()=>vi.useRealTimers());

it('열 때와 화면으로 돌아올 때 서버 갱신을 확인하며 숨길 때는 요청하지 않는다',async()=>{
  const f=fixture();await f.updater.start('./');expect(f.registration.update).toHaveBeenCalledTimes(1);
  expect(f.sw.register).toHaveBeenCalledWith('./sw.js',{scope:'./',updateViaCache:'none'});
  f.page.visibilityState='hidden';f.page.dispatchEvent(new Event('visibilitychange'));
  expect(f.registration.update).toHaveBeenCalledTimes(1);
  f.page.visibilityState='visible';f.page.dispatchEvent(new Event('visibilitychange'));
  await vi.waitFor(()=>expect(f.registration.update).toHaveBeenCalledTimes(2));
});

it('시작 전 새 판 제어권은 한 번만 자동 적용하고 같은 판이면 반복 재시작하지 않는다',async()=>{
  const f=fixture();await f.updater.start('./');f.change('A');
  await new Promise(r=>setTimeout(r,30));expect(f.reload).not.toHaveBeenCalled();
  f.change('B');await vi.waitFor(()=>expect(f.reload).toHaveBeenCalledTimes(1));
  f.change('B');await new Promise(r=>setTimeout(r,30));expect(f.reload).toHaveBeenCalledTimes(1);
});

it('최초 제어권 획득으로 격리 헤더가 필요할 때 한 번 새로고침한다',async()=>{
  const f=fixture(false);f.sw.controller=null;await f.updater.start('./');f.change('A');
  await vi.waitFor(()=>expect(f.reload).toHaveBeenCalledTimes(1));
});

it('게임 로딩/플레이 중에는 알림만 표시하며 취소하면 진행을 보존한다',async()=>{
  const f=fixture();await f.updater.start('./');f.setPlaying(true);f.change('B');
  await vi.waitFor(()=>expect(f.notify).toHaveBeenCalled());expect(f.reload).not.toHaveBeenCalled();
  f.confirm.mockReturnValue(false);f.updater.apply();expect(f.reload).not.toHaveBeenCalled();
  expect(f.confirm).toHaveBeenCalledWith('저장 안 한 진행은 사라집니다 — 계속?');
  f.confirm.mockReturnValue(true);f.updater.apply();expect(f.reload).toHaveBeenCalledTimes(1);
});

it('수동 확인에서 새 판이면 활성화를 기다리고 확인 없이 게임을 재시작하지 않는다',async()=>{
  const f=fixture();await f.updater.start('./');f.setPlaying(true);f.confirm.mockReturnValue(false);
  f.registration.update.mockImplementationOnce(async()=>{
    const worker=new Worker('B');worker.state='installing';f.registration.installing=worker;
    setTimeout(()=>{worker.state='activated';f.registration.installing=null;f.registration.active=worker;f.sw.controller=worker;worker.dispatchEvent(new Event('statechange'));f.sw.dispatchEvent(new Event('controllerchange'));},20);
    return f.registration;
  });
  await f.updater.check();expect(f.confirm).toHaveBeenCalledTimes(1);expect(f.reload).not.toHaveBeenCalled();
  expect(f.message).toHaveBeenLastCalledWith('새 판이 준비됐습니다. 저장한 뒤 다시 시작해 주세요.');
  f.confirm.mockReturnValue(true);await f.updater.check();expect(f.reload).toHaveBeenCalledTimes(1);
});

it('최신 판 안내는 내부 해시 대신 화면용 버전을 보여 준다',async()=>{
  const f=fixture(true,undefined,'v1.0.70');await f.updater.start('./');await f.updater.check();
  expect(f.message).toHaveBeenLastCalledWith('이미 최신 판입니다 (v1.0.70)');
});

it('최신 판과 서버 연결 실패를 구분하고 복귀 중 실패는 조용히 기록한다',async()=>{
  const f=fixture();await f.updater.start('./');await f.updater.check();
  expect(f.message).toHaveBeenLastCalledWith('이미 최신 판입니다 (A)');
  f.registration.update.mockRejectedValue(new TypeError('offline'));await f.updater.check();
  expect(f.message).toHaveBeenLastCalledWith('서버에 닿지 않습니다');expect(f.reload).not.toHaveBeenCalled();
  const count=f.message.mock.calls.length;f.page.dispatchEvent(new Event('visibilitychange'));
  await vi.waitFor(()=>expect(f.log).toHaveBeenCalled());expect(f.message).toHaveBeenCalledTimes(count);
});

it('새 판 설치 실패를 최신 판이라고 알리지 않는다',async()=>{
  const f=fixture();await f.updater.start('./');
  f.registration.update.mockImplementationOnce(async()=>{
    const worker=new Worker('B');worker.state='installing';f.registration.installing=worker;
    setTimeout(()=>{worker.state='redundant';worker.dispatchEvent(new Event('statechange'));},10);
    return f.registration;
  });
  await f.updater.check();expect(f.message).toHaveBeenLastCalledWith('새 판을 받지 못했습니다. 다시 시도해 주세요.');expect(f.reload).not.toHaveBeenCalled();
});

it('처음부터 제어 중인 워커가 화면보다 새 판이면 놓친 이벤트 없이 적용한다',async()=>{
  const f=fixture();f.registration.active.version='B';f.registration.active.builtAt=200;await f.updater.start('./');
  await vi.waitFor(()=>expect(f.reload).toHaveBeenCalledTimes(1));
});

it('새 화면보다 오래된 활성 워커는 설치 실패 후에도 새 판으로 오인하지 않는다',async()=>{
  const f=fixture();f.registration.active.version='OLD';f.registration.active.builtAt=50;
  await f.updater.start('./');await new Promise(r=>setTimeout(r,30));
  expect(f.reload).not.toHaveBeenCalled();expect(f.notify).not.toHaveBeenCalled();
});

it('실제 제어권 교체는 빌드 시각이 과거인 되돌리기 버전도 적용한다',async()=>{
  const f=fixture();await f.updater.start('./');f.change('ROLLBACK');
  await vi.waitFor(()=>expect(f.reload).toHaveBeenCalledTimes(1));
});

it('서버가 계속 오래된 HTML을 주어도 동일 판 조합으로 자동 재시작을 반복하지 않는다',async()=>{
  const values=new Map<string,string>();
  const history={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value);},removeItem:(key:string)=>{values.delete(key);}};
  const first=fixture(true,history);first.registration.active.version='B';first.registration.active.builtAt=200;
  await first.updater.start('./');await vi.waitFor(()=>expect(first.reload).toHaveBeenCalledTimes(1));
  const again=fixture(true,history);again.registration.active.version='B';again.registration.active.builtAt=200;
  await again.updater.start('./');await new Promise(r=>setTimeout(r,30));expect(again.reload).not.toHaveBeenCalled();
  again.updater.apply();expect(again.reload).toHaveBeenCalledTimes(1);
});

it('최신 화면을 연 동안 구 워커가 새 워커를 설치 중이면 구 버전으로 반복 재시작하지 않는다',async()=>{
  const f=fixture();f.registration.active.version='OLD';
  const incoming=new Worker('A');incoming.state='installing';f.registration.installing=incoming;
  await f.updater.start('./');await new Promise(r=>setTimeout(r,30));
  expect(f.reload).not.toHaveBeenCalled();
});
