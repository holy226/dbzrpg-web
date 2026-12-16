import {expect,it} from 'vitest';
import {displayConfig,webPatches,DISPLAY_PROFILE} from './display-profile';
it('글자 보정이 기존 패치 뒤에 한 번만 등록되고 프로필 값은 유지된다',()=>{
 const config=displayConfig({preloadScript:['Web/text_refinements.rb','Web/text_refinements.rb']},'high');
 expect(config.preloadScript.filter(p=>p==='Web/text_refinements.rb')).toHaveLength(1);
 expect(Object.keys(webPatches(false)).at(-3)).toBe('Web/text_refinements.rb');
 expect(DISPLAY_PROFILE).toBe('noto-h2-v3');
});
