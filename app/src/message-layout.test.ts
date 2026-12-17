import {expect,it} from 'vitest';
import {displayConfig,webPatches} from './display-profile';

it('기존 번들에도 메시지 조판 패치를 중복 없이 선택 조판 앞에 넣는다',()=>{
 for(const quality of ['basic','high'] as const){
  const config=displayConfig({preloadScript:['keep.rb','Web/message_layout.rb','Web/message_layout.rb']},quality);
  expect(config.preloadScript.filter(p=>p==='Web/message_layout.rb')).toHaveLength(1);
  expect(config.preloadScript.indexOf('Web/message_layout.rb')).toBeLessThan(config.preloadScript.indexOf('Web/battle_selection_layout.rb'));
  expect(webPatches(false)['Web/message_layout.rb']).toBeTruthy();
 }
});
