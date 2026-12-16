import {afterEach,expect,it,vi} from 'vitest';
import {fetchFontAssets} from './display-profile';
afterEach(()=>vi.unstubAllGlobals());
it('카드 한자용 명조 글꼴과 그 라이선스도 함께 읽는다',async()=>{
  const seen:string[]=[];
  vi.stubGlobal('fetch',async(url:string)=>{seen.push(url);return new Response('x');});
  const assets=await fetchFontAssets('/b/');
  expect(seen).toEqual(expect.arrayContaining(['/b/fonts/NotoSerifJP-Bold-cards.otf','/b/licenses/OFL-NotoSerifJP.txt']));
  expect(assets.kanji).toBeInstanceOf(Blob);expect(assets.kanjiLicense).toBeInstanceOf(Blob);
});
