import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {patchErrorStack,patchMailboxGuard} from './engine-guard.mjs';
const source=readFileSync(new URL('../public/runner/mkxp-z_libretro.js',import.meta.url),'utf8');
it('실제 실행기에 우편함 보호와 오류 기록을 한 번씩 넣는다',()=>{
  const patched=patchErrorStack(patchMailboxGuard(source));
  expect(patched).not.toContain('wait.value.then(checkMailbox);');expect(patched.split('webMailboxGeneration||0')).toHaveLength(2);expect(patched.split('[web-engine] error stack')).toHaveLength(2);
});
it('실행기가 바뀌어 자리를 못 찾으면 빌드를 멈춘다',()=>{for(const patch of [patchMailboxGuard,patchErrorStack])expect(()=>patch('다른 내용')).toThrow('삽입 위치');});
