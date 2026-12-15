import {expect,it} from 'vitest';
import {FramePerformance} from './performance';
it('실제 업데이트 수와 구간으로 FPS와 평균 프레임 시간을 계산한다',()=>{
 const p=new FramePerformance();expect(p.accept('[WP_FRAME]\t60\t2000\tScene_Map')).toBe(true);
 expect(p.sample).toMatchObject({fps:30,frameMs:1000/30,scene:'Scene_Map'});
 expect(p.accept('[WP_FRAME]\t0\t2000\tScene_Map')).toBe(false);
 expect(p.accept('[WP_FRAME]\t30\tNaN\tScene_Map')).toBe(false);
});
it('활성 필드와 전투가 연속 20초 느릴 때 한 번만 제안한다',()=>{
 const p=new FramePerformance();for(let i=0;i<9;i++)p.accept('[WP_FRAME]\t30\t2000\tScene_Map');expect(p.shouldSuggest).toBe(false);
 p.accept('[WP_FRAME]\t30\t2000\tScene_Map');expect(p.shouldSuggest).toBe(true);
 p.dismiss();for(let i=0;i<20;i++)p.accept('[WP_FRAME]\t30\t2000\tScene_Db_Battle');expect(p.shouldSuggest).toBe(false);
});
it('로딩과 빠른 구간과 일시정지와 긴 공백은 연속 저성능 시간을 끊는다',()=>{
 for(const gap of ['[WP_FRAME]\t30\t2000\tScene_File','[WP_FRAME]\t60\t2000\tScene_Map','[WP_FRAME]\t30\t10000\tScene_Map']){
  const p=new FramePerformance();for(let i=0;i<9;i++)p.accept('[WP_FRAME]\t30\t2000\tScene_Map');p.accept(gap);p.accept('[WP_FRAME]\t30\t2000\tScene_Map');expect(p.shouldSuggest).toBe(false);
 }
 const p=new FramePerformance();for(let i=0;i<9;i++)p.accept('[WP_FRAME]\t30\t2000\tScene_Map');p.pause();p.accept('[WP_FRAME]\t30\t2000\tScene_Map');expect(p.shouldSuggest).toBe(false);p.resume();p.accept('[WP_FRAME]\t30\t2000\tScene_Map');expect(p.shouldSuggest).toBe(false);
});
it('2초보다 짧아 표본이 없는 장면 전환도 연속 저성능 시간을 끊는다',()=>{
 const p=new FramePerformance();for(let i=0;i<9;i++)p.accept('[WP_FRAME]\t30\t2000\tScene_Map');
 p.accept('[WP_RESET]');p.accept('[WP_FRAME]\t30\t2000\tScene_Map');expect(p.shouldSuggest).toBe(false);
});
