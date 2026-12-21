import {expect,it} from 'vitest';
import {displayConfig,webPatches,DISPLAY_PROFILE} from './display-profile';
it('기존 번들에 전투 선택 조판 패치를 복귀 패치 앞에 한 번 등록한다',()=>{
 for(const quality of ['basic','high'] as const){
  const c=displayConfig({preloadScript:['keep.rb','Web/battle_selection_layout.rb','Web/battle_selection_layout.rb']},quality);
  expect(c.preloadScript.filter(p=>p==='Web/battle_selection_layout.rb')).toHaveLength(1);
  expect(c.preloadScript.slice(-6)).toEqual(['Web/battle_selection_layout.rb','Web/uniform_text.rb','Web/option_defaults.rb','Web/autosave_menu.rb','Web/title_return.rb','Web/method_split.rb']);
  expect(c.preloadScript).toContain('Web/message_layout.rb');
  expect(webPatches(false)['Web/battle_selection_layout.rb']).toBeTruthy();
  expect(DISPLAY_PROFILE).toBe('noto-h2-v3');
 }
});
