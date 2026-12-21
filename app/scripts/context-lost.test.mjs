import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {patchContextLost} from './context-lost.mjs';
it('실제 실행기의 그래픽 생성 자리에 끊김 알림을 한 번 넣는다',()=>{
  const patched=patchContextLost(readFileSync(new URL('../public/runner/mkxp-z_libretro.js',import.meta.url),'utf8'));
  expect(patched.split('[web-engine] WebGL context lost')).toHaveLength(2);
});
it('실행기가 바뀌어 자리를 못 찾으면 빌드를 멈춘다',()=>{expect(()=>patchContextLost('다른 내용')).toThrow('삽입 위치');});
