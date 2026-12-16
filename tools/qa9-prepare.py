"""QA9 계측 번들 작성. 게임 자료는 local에만 쓴다."""
import base64
import json
import shutil
import zipfile
import zlib
import re
import sys
from pathlib import Path
from phase1_build import marshal_load, marshal_dump, sha256

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'local/feedback/qa9'
SOURCE = ROOT.parent / 'rpg-web/local/runner/aeth/aetherion.mkxpz'
SAVES = ROOT.parent / 'rpg-web/local/feedback/phase2-final/saves.zip'
def main():
    OUT.mkdir(parents=True, exist_ok=True)
    # 실행 중 문자열은 잉크 계측에서 수집한다.
    hashes = [sha256(SOURCE), sha256(SAVES)]
    with zipfile.ZipFile(SOURCE) as src, zipfile.ZipFile(OUT/'audit.mkxpz','w') as dst:
        config=json.loads(src.read('mkxp.json'))
        profile_source=(ROOT/'app/src/display-profile.ts').read_text(encoding='utf8')
        aliases=re.findall(r"'([^']*)'",re.search(r'export const fontAliases=\[(.*?)\];',profile_source).group(1))
        existing=[s.split('>')[0] for s in config.get('fontSub',[])]
        config.update(enableHires=True,framebufferScalingFactor=2,textureScalingFactor=2,atlasScalingFactor=2,
                      webDisplayProfile='noto-h2-v3',webTextQuality='high',webTextShadow=False,
                      fontSub=[s+'>Noto Sans KR' for s in dict.fromkeys(existing+aliases) if s and s!='Noto Sans KR'])
        patches=['text_shadow','data_cache','performance','screen_layout','image_text','message_spacing','kanji_text','text_refinements','card_art'] + (['text_bounds'] if (ROOT/'patches/text_bounds.rb').exists() else []) + ['text_copy_bounds','status_badge']
        config['preloadScript']=['Web/encoding.rb','Web/legacy_numeric.rb']+['Web/'+s+'.rb' for s in patches]
        for info in src.infolist():
            if info.filename=='mkxp.json' or info.filename.startswith('Fonts/') or info.filename in ['Web/'+s+'.rb' for s in patches]:
                continue
            if info.filename == 'Data/ScriptsWeb.rvdata':
                scripts = marshal_load(src.read(info))
                index = next(i for i,e in enumerate(scripts) if e[1] == b'Main')
                probe=(ROOT/'tools/qa8-font-invariant.rb').read_bytes().replace(b'QA8',b'QA9')
                probe+=(ROOT/'tools/qa9-copy-audit.rb').read_bytes().replace(b'\xef\xbb\xbf',b'')
                probe+=b'QA9_FAST = true\n' if '--fast' in sys.argv else b''
                probe+=(ROOT/'tools/qa9-selftest.rb').read_bytes().replace(b'\xef\xbb\xbf',b'')
                probe+=b'QA9_SELFTEST = true\n' if '--selftest' in sys.argv else b''
                probe+=(ROOT/'tools/qa9-badge-probe.rb').read_bytes().replace(b'\xef\xbb\xbf',b'')
                probe+=(ROOT/'tools/qa9-probe.rb').read_bytes().replace(b'\xef\xbb\xbf',b'')
                scripts.insert(index,[0x5142,b'Web_QA9',zlib.compress(probe)])
                dst.writestr(info,marshal_dump(scripts))
            else:
                with src.open(info) as source, dst.open(info,'w') as target:
                    shutil.copyfileobj(source,target,1024*1024)
        for patch in patches:
            dst.writestr('Web/'+patch+'.rb',(ROOT/('patches/'+patch+'.rb')).read_text(encoding='utf-8-sig').replace('\r\n','\n'))
        dst.writestr('Fonts/NotoSansKR-Regular.ttf',(ROOT/'app/public/fonts/NotoSansKR-Regular.ttf').read_bytes())
        dst.writestr('Fonts/OFL-NotoSansKR.txt',(ROOT/'app/public/licenses/OFL-NotoSansKR.txt').read_bytes())
        dst.writestr('mkxp.json',json.dumps(config,ensure_ascii=False))
    with zipfile.ZipFile(SAVES) as src:
        saves={e.filename:base64.b64encode(src.read(e)).decode('ascii') for e in src.infolist() if not e.is_dir()}
    (OUT/'saves.json').write_text(json.dumps(saves),encoding='utf8')
    assert hashes == [sha256(SOURCE),sha256(SAVES)]
    (OUT/'fixture.json').write_text(json.dumps({'sourceSha256':hashes[0],'savesSha256':hashes[1],'sourceUnchanged':True}),encoding='utf8')
    print('QA9 fixture ready; sources unchanged')

if __name__ == '__main__':
    main()

