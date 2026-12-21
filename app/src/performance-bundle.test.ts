import {expect,it} from 'vitest';
import {displayConfig,webPatches} from './display-profile';
it('새 설정은 중복 preload를 제거하고 캐시와 성능 패치를 정확히 한 번 등록한다',()=>{
 const c=displayConfig({preloadScript:['keep.rb','Web/data_cache.rb','Web/performance.rb','Web/screen_layout.rb','Web/image_text.rb','Web/data_cache.rb']},'high');
 expect(c.preloadScript).toEqual(['keep.rb','Web/text_shadow.rb','Web/data_cache.rb','Web/performance.rb','Web/screen_layout.rb','Web/image_text.rb','Web/message_spacing.rb','Web/kanji_text.rb','Web/text_refinements.rb','Web/card_art.rb','Web/text_bounds.rb','Web/text_copy_bounds.rb','Web/battle_number_background.rb','Web/status_badge.rb','Web/message_layout.rb','Web/battle_selection_layout.rb','Web/uniform_text.rb','Web/option_defaults.rb','Web/autosave_menu.rb','Web/title_return.rb','Web/method_split.rb']);
 expect(Object.keys(webPatches(false))).toEqual(['Web/text_shadow.rb','Web/data_cache.rb','Web/performance.rb','Web/screen_layout.rb','Web/image_text.rb','Web/message_spacing.rb','Web/kanji_text.rb','Web/text_refinements.rb','Web/card_art.rb','Web/text_bounds.rb','Web/text_copy_bounds.rb','Web/battle_number_background.rb','Web/status_badge.rb','Web/message_layout.rb','Web/battle_selection_layout.rb','Web/uniform_text.rb','Web/option_defaults.rb','Web/autosave_menu.rb','Web/title_return.rb','Web/method_split.rb']);
});
