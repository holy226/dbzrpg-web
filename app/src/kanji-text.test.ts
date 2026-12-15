import {expect,it} from 'vitest';
import {displayConfig,webPatches} from './display-profile';

it('한자 패치는 두 품질에서 이전 후에도 한 번만 설치된다',()=>{
  for(const quality of ['high','basic'] as const){
    const config=displayConfig({preloadScript:['keep.rb','Web/kanji_text.rb','Web/kanji_text.rb']},quality);
    expect(config.preloadScript.filter(p=>p==='Web/kanji_text.rb')).toHaveLength(1);
    expect(Object.keys(webPatches(false))).toContain('Web/kanji_text.rb');
    expect(displayConfig(config,quality)).toEqual(config);
  }
});
