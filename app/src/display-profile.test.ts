import {expect,it} from 'vitest';
import {displayConfig,normalizeTextQuality,renderSize,readBundleTextQuality,normalizeTextShadow,SHADOW_PATH,shadowPatch} from './display-profile';
import {StoredZipWriter} from './archive';

it('기본 고화질은 Noto 직접 별칭과 H2를 사용한다',()=>{
  const c=displayConfig({fontSub:['Custom>Galmuri11'],windowTitle:'keep'},'high');
  expect(c).toMatchObject({enableHires:true,framebufferScalingFactor:2,textureScalingFactor:2,atlasScalingFactor:2,windowTitle:'keep'});
  expect(c.fontSub).toContain('Custom>Noto Sans KR');
  expect(c.fontSub).toContain('Galmuri11>Noto Sans KR');
  expect(c.fontSub.every((s:string)=>s.endsWith('>Noto Sans KR'))).toBe(true);
  expect(normalizeTextQuality(undefined)).toBe('high');
  expect(normalizeTextQuality('broken')).toBe('high');
  expect(renderSize('high')).toEqual({width:1280,height:960});
});
it('시작 직전에는 다른 탭의 선택값 대신 실제 번들의 배율을 읽는다',async()=>{
  for(const quality of ['high','basic'] as const){
    const parts:Uint8Array<ArrayBuffer>[]=[];const w=new StoredZipWriter(async b=>{parts.push(b.slice());});
    await w.add('mkxp.json',new Blob([JSON.stringify(displayConfig({},quality))]));await w.close();
    expect(await readBundleTextQuality(new Blob(parts))).toBe(quality);
  }
});
it('기본 모드는 글꼴을 유지하고 내부 배율만 1배로 바꾼다',()=>{
  expect(displayConfig({},'basic')).toMatchObject({enableHires:false,framebufferScalingFactor:1,textureScalingFactor:1,atlasScalingFactor:1});
  expect(renderSize('basic')).toEqual({width:640,height:480});
});
it('그림자는 기본 끔이며 두 품질 모두 기존 preload 뒤에 정책을 한 번만 넣는다',()=>{
  expect(normalizeTextShadow(undefined)).toBe(false);expect(normalizeTextShadow('true')).toBe(false);expect(normalizeTextShadow(true)).toBe(true);
  for(const quality of ['high','basic'] as const){
    const off=displayConfig({preloadScript:['keep.rb',SHADOW_PATH,SHADOW_PATH]},quality);
    expect(off.webTextShadow).toBe(false);expect(off.preloadScript).toEqual(['keep.rb',SHADOW_PATH,'Web/data_cache.rb','Web/performance.rb','Web/screen_layout.rb','Web/image_text.rb','Web/message_spacing.rb','Web/kanji_text.rb','Web/text_refinements.rb','Web/card_art.rb','Web/text_bounds.rb','Web/text_copy_bounds.rb','Web/battle_number_background.rb','Web/status_badge.rb','Web/message_layout.rb','Web/battle_selection_layout.rb','Web/uniform_text.rb','Web/option_defaults.rb','Web/autosave_menu.rb','Web/title_return.rb','Web/method_split.rb']);
    expect(displayConfig(off,quality,true).webTextShadow).toBe(true);
  }
  expect(shadowPatch(false)).toContain('ENABLED = false');expect(shadowPatch(true)).toContain('ENABLED = true');
});

it('통합 프로필은 새 패치를 정해진 순서로 한 번씩 등록한다',()=>{
  for(const quality of ['high','basic'] as const){
    const paths=['Web/text_shadow.rb','Web/data_cache.rb','Web/performance.rb','Web/screen_layout.rb','Web/image_text.rb','Web/message_spacing.rb','Web/kanji_text.rb','Web/text_refinements.rb','Web/card_art.rb','Web/text_bounds.rb','Web/text_copy_bounds.rb','Web/battle_number_background.rb','Web/status_badge.rb','Web/message_layout.rb','Web/battle_selection_layout.rb','Web/uniform_text.rb','Web/option_defaults.rb','Web/autosave_menu.rb','Web/title_return.rb','Web/method_split.rb'];
    const config=displayConfig({preloadScript:['keep.rb',...paths.reverse(),...paths]},quality);
    expect(config.preloadScript).toEqual(['keep.rb','Web/text_shadow.rb','Web/data_cache.rb','Web/performance.rb','Web/screen_layout.rb','Web/image_text.rb','Web/message_spacing.rb','Web/kanji_text.rb','Web/text_refinements.rb','Web/card_art.rb','Web/text_bounds.rb','Web/text_copy_bounds.rb','Web/battle_number_background.rb','Web/status_badge.rb','Web/message_layout.rb','Web/battle_selection_layout.rb','Web/uniform_text.rb','Web/option_defaults.rb','Web/autosave_menu.rb','Web/title_return.rb','Web/method_split.rb']);
    expect(config.webDisplayProfile).toBe('noto-h2-v3');
    expect(displayConfig(config,quality)).toEqual(config);
  }
});
