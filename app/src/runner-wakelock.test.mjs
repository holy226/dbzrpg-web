import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
it('화면 깨움 권한 거절은 처리된 진단 출력으로 남고 미처리 거절이 되지 않는다',async()=>{
  const source=readFileSync(new URL('../public/runner/mkxp-z_libretro.js',import.meta.url),'utf8');
  const start=source.indexOf('async function PlatformEmscriptenDoSetWakeLock('),end=source.indexOf('function PlatformEmscriptenOnWindowResize()',start);
  const state={};const messages=[];
  const request=Function('navigator','RPE','err',source.slice(start,end)+';return PlatformEmscriptenDoSetWakeLock;')({wakeLock:{request:async()=>{throw new DOMException('거절','NotAllowedError');}}},state,(s)=>messages.push(s));
  await request(true);await expect(state.sentinelPromise).resolves.toBeNull();expect(messages.join(' ')).toContain('NotAllowedError');await request(false);
});
