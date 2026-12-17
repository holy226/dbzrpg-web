import {expect,it} from 'vitest';
import {displayVersion,gitCommitCount} from './display-version.mjs';
it('커밋 수로 v1.0.N 형태의 화면용 버전을 만든다',()=>{
  expect(displayVersion(70)).toBe('v1.0.70');expect(displayVersion(0)).toBe('v1.0.0');
});
it('git 커밋 수를 읽고 git이 없으면 0으로 둔다',()=>{
  expect(gitCommitCount(()=>'70\n')).toBe(70);expect(gitCommitCount(()=>{throw Error('no git');})).toBe(0);
});
