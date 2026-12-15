import {expect,it,vi} from 'vitest';
import {finishGameFileWorker} from './game-file-worker';

// 새 파일로 바뀐 경우 워커 종료와 문서 교체 전에 실행 준비가 노출되는 회귀를 잡는다.
it('가져오기/이전 성공은 워커를 먼저 종료하고 새 문서를 요청하며 현재 문서 실행을 막는다',()=>{
 const events:string[]=[];
 const ready=finishGameFileWorker({done:{name:'new.mkxpz'},changed:true},()=>events.push('terminate'),()=>events.push('reload'));
 expect(events).toEqual(['terminate','reload']);expect(ready).toBe(false);
});
it('이미 최신인 번들은 워커만 종료하고 바로 시작할 수 있다',()=>{
 const reload=vi.fn(),terminate=vi.fn();
 expect(finishGameFileWorker({done:true,changed:false},terminate,reload)).toBe(true);
 expect(terminate).toHaveBeenCalledOnce();expect(reload).not.toHaveBeenCalled();
});
it('실패는 워커를 정리한 뒤 오류로 전달하고 새로고침하지 않는다',()=>{
 const reload=vi.fn(),terminate=vi.fn();
 expect(()=>finishGameFileWorker({error:'쓰기 실패'},terminate,reload)).toThrow('쓰기 실패');
 expect(terminate).toHaveBeenCalledOnce();expect(reload).not.toHaveBeenCalled();
});
it('진행 알림은 완료로 취급하지 않는다',()=>{
 const terminate=vi.fn(),reload=vi.fn();
 expect(finishGameFileWorker({progress:'50%'},terminate,reload)).toBeUndefined();
 expect(terminate).not.toHaveBeenCalled();expect(reload).not.toHaveBeenCalled();
});
