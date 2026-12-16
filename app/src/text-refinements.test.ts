import {expect,it} from 'vitest';
import {displayConfig,webPatches,DISPLAY_PROFILE} from './display-profile';
it('글자 보정이 기존 패치 뒤에 한 번만 등록되고 프로필 값은 유지된다',()=>{
 const config=displayConfig({preloadScript:['Web/text_refinements.rb','Web/text_refinements.rb']},'high');
 expect(config.preloadScript.filter(p=>p==='Web/text_refinements.rb')).toHaveLength(1);
 const order=Object.keys(webPatches(false));
 expect(order.indexOf('Web/text_refinements.rb')).toBe(order.indexOf('Web/kanji_text.rb')+1);
 expect(order.indexOf('Web/card_art.rb')).toBe(order.indexOf('Web/text_refinements.rb')+1);
 expect(DISPLAY_PROFILE).toBe('noto-h2-v3');
});
