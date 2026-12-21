import {expect,it} from 'vitest';
import {displayConfig,webPatches} from './display-profile';
it('거대 메서드 나누기 패치는 다른 원문 패치가 모두 끝난 뒤 마지막에 실행된다',()=>{
  const preloads=displayConfig({},'high').preloadScript as string[];
  expect(preloads.at(-1)).toBe('Web/method_split.rb');
  const source=webPatches(false)['Web/method_split.rb'];
  expect(source).toContain('def anime_pattern n');
  expect(source).toContain('def z1field event_no');
  expect(source).toContain('WebMethodSplit.define(self');
  expect(source).toContain('klass.module_eval(job[:original]');
  // 실제 코어 비교 시험(tools/method-split-*.rb)은 시험 빌드에만 붙인다.
  expect(source).not.toMatch(/MS_SELFTEST|MS_REAL|MSRealCheck/);
});
it('조각 앞의 변수 선언을 a = b = … 로 잇지 않는다(이름마다 번역이 깊어져 아이폰 스택이 넘친다)',()=>{
  const source=webPatches(false)['Web/method_split.rb'];
  expect(source).not.toContain("join(' = ')");expect(source).toContain("pre.map { |v| v + ' = nil' }.join('; ')");
});
