import {expect,it} from 'vitest';
import * as art from './card-art';
it('24개 상태 유파를 원본 class_id에서 배지 칸으로 연결하고 주황 아이콘은 제외한다',()=>{
  expect(art).toHaveProperty('statusBadgeSlot');
  const slot=(art as unknown as {statusBadgeSlot:(id:number)=>number|null}).statusBadgeSlot;
  const ids=[1,2,3,4,5,6,...Array.from({length:18},(_,i)=>i+8)];
  expect(ids.map(id=>slot(id))).toEqual(Array.from({length:24},(_,i)=>i));
  for(const id of [0,7,26,-1,1.5,NaN])expect(slot(id)).toBeNull();
});
it('배지는 얼굴 아래 원래 64×32 영역에 들어가며 전투력 행 앞에서 끝난다',()=>{
  expect(art).toHaveProperty('STATUS_BADGE');
  const badge=(art as unknown as {STATUS_BADGE:{x:number;y:number;w:number;h:number;sheetW:number;sheetH:number}}).STATUS_BADGE;
  expect(badge).toEqual({x:2,y:64,w:60,h:32,sheetW:128,sheetH:68});
  expect(badge.x).toBeGreaterThanOrEqual(0);expect(badge.x+badge.w).toBeLessThanOrEqual(64);
  expect(badge.y).toBeGreaterThanOrEqual(64);expect(badge.y+badge.h).toBeLessThanOrEqual(96);
  expect(Math.abs(badge.w/badge.h-badge.sheetW/badge.sheetH)).toBeLessThan(.01);
});
