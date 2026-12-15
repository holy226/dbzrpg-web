import { afterEach, expect, it, vi } from 'vitest';
import { Diagnostics } from './diagnostics';
it('실행기 성능 로그를 받아 진단에 노출하고 새 실행에서 초기화한다',()=>{
 vi.useFakeTimers();const d=new Diagnostics();d.runner('printErr','[mkxp-z stdout] [WP_FRAME]\t60\t2000\tScene_Map');
 expect(d.performance.sample?.fps).toBe(30);d.begin();expect(d.performance.sample).toBeUndefined();
});
afterEach(()=>vi.useRealTimers());
it('성능 샘플은 내부 값만 갱신하며 진단의 오류를 밀어내지 않는다',()=>{
 const d=new Diagnostics();d.runner('printErr','중요 오류');
 for(let i=0;i<450;i++)d.runner('printErr','[mkxp-z stdout] [WP_FRAME]\t60\t2000\tScene_Map');
 expect(d.performance.sample?.fps).toBe(30);expect(d.text()).toContain('중요 오류');expect(d.text()).not.toContain('[WP_FRAME]');
 d.runner('print','[WP_RESET]');expect(d.text()).not.toContain('[WP_RESET]');
 d.runner('printErr','[WP_FRAME] malformed 실제 오류');expect(d.text()).toContain('실제 오류');
});
it('여러 줄과 순환 객체도 기록하고 최근 400줄만 보존한다',()=>{
  const d=new Diagnostics(); const circular:any={};circular.self=circular;
  d.log('test',circular,Error('원인'));expect(d.text()).toContain('원인');
  d.log('test',Array.from({length:405},(_,i)=>`행-${i}`).join('\n'));
  expect(d.text().split('\n')).toHaveLength(400);expect(d.text()).not.toContain('행-4\n');expect(d.text()).toContain('행-404');
});
it('20초 동안 출력이 없거나 초기 출력 뒤 준비가 멈추면 경고한다',()=>{
  vi.useFakeTimers();const d=new Diagnostics();d.begin();vi.advanceTimersByTime(20000);
  expect(d.notice).toContain('20초');expect(d.notice).toContain('출력');
  d.begin();d.runner('print','첫 로그');vi.advanceTimersByTime(20000);expect(d.notice).toContain('준비');
});
it('시작 완료와 출력이 있으면 경고하지 않고 예외는 이후 단계로 지우지 않는다',()=>{
  vi.useFakeTimers();const d=new Diagnostics();d.begin();d.runner('print','정상');d.started();vi.advanceTimersByTime(20000);expect(d.notice).toBe('');
  d.fail(Error('실패'));d.stage('다음 단계');d.started();expect(d.notice).toContain('실패');
});
it('전역 콘솔과 예외를 수집하며 원래 콘솔도 호출한다',()=>{
  const target=new EventTarget() as any;const original=vi.fn();const host={log:original,warn:original,error:original};
  const d=new Diagnostics();const restore=d.install(target,host);host.log('출력',42);
  const event=new Event('error');Object.assign(event,{error:Error('전역 예외')});target.dispatchEvent(event);
  const rejection=new Event('unhandledrejection');Object.assign(rejection,{reason:Error('거절')});target.dispatchEvent(rejection);
  expect(original).toHaveBeenCalledWith('출력',42);expect(d.text()).toContain('전역 예외');expect(d.text()).toContain('거절');expect(d.notice).toContain('거절');restore();expect(host.log).toBe(original);
});
it('늦게 실행기 출력이 재개되면 무출력 경고를 해제하되 예외는 유지한다',()=>{
  vi.useFakeTimers();const d=new Diagnostics();d.begin();d.started();vi.advanceTimersByTime(20000);expect(d.notice).toContain('20초');
  d.runner('print','늦은 출력');expect(d.notice).toBe('');d.fail('실제 예외');d.runner('print','후속 출력');expect(d.notice).toContain('실제 예외');
});
