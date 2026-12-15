"""읽기 전용 게임과 세이브를 local/ 시험 번들로 복사하고 계측만 추가한다."""
import base64
import json
import re
import sys
import shutil
import zipfile
import zlib
from pathlib import Path
from phase1_build import marshal_load, marshal_dump, sha256

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'local/feedback/lane-screen-audit'
SOURCE = ROOT.parent / 'rpg-web/local/runner/aeth/aetherion.mkxpz'
SAVES = ROOT.parent / 'rpg-web/local/feedback/phase2-final/saves.zip'
OUT.mkdir(parents=True, exist_ok=True)
before = [sha256(SOURCE), sha256(SAVES)]
with zipfile.ZipFile(SOURCE) as src, zipfile.ZipFile(OUT / 'audit.mkxpz', 'w') as dst:
    config = json.loads(src.read('mkxp.json'))
    profile = (ROOT / 'app/src/display-profile.ts').read_text(encoding='utf-8')
    aliases = re.findall(r"'([^']*)'", re.search(r'fontAliases=\[(.*?)\]', profile).group(1))
    names = list(dict.fromkeys([s.split('>')[0] for s in config.get('fontSub', [])] + aliases))
    config.update(enableHires=True, framebufferScalingFactor=2, textureScalingFactor=2, atlasScalingFactor=2,
                  fontSub=[n+'>Noto Sans KR' for n in names if n and n != 'Noto Sans KR'],
                  preloadScript=[p for p in config.get('preloadScript', []) if p not in ['Web/text_shadow.rb','Web/screen_layout.rb']]+['Web/text_shadow.rb','Web/screen_layout.rb'],
                  webDisplayProfile='noto-h2-v2', webTextQuality='high', webTextShadow=False)
    for info in src.infolist():
        if info.filename.lower() in ['mkxp.json','fonts/galmuri11.ttf','fonts/ofl-galmuri.txt','fonts/notosanskr-regular.ttf','fonts/ofl-notosanskr.txt','web/text_shadow.rb']:
            continue
        if info.filename == 'Data/ScriptsWeb.rvdata':
            scripts = marshal_load(src.read(info))
            index = next(i for i, s in enumerate(scripts) if s[1] == b'Main')
            probe = (ROOT / 'tools/screen-audit-probe.rb').read_bytes()
            if '--focus' in sys.argv:
                probe = b'$screen_audit_focus = true\n' + probe
            scripts.insert(index, [0x5341, b'Web_ScreenAudit', zlib.compress(probe)])
            dst.writestr(info, marshal_dump(scripts))
        else:
            with src.open(info) as r, dst.open(info, 'w') as w:
                shutil.copyfileobj(r, w, 1024 * 1024)
    dst.writestr('mkxp.json', json.dumps(config, ensure_ascii=False))
    dst.writestr('Fonts/NotoSansKR-Regular.ttf', (ROOT / 'app/public/fonts/NotoSansKR-Regular.ttf').read_bytes())
    dst.writestr('Fonts/OFL-NotoSansKR.txt', (ROOT / 'app/public/licenses/OFL-NotoSansKR.txt').read_bytes())
    dst.writestr('Web/text_shadow.rb', (ROOT / 'patches/text_shadow.rb').read_text(encoding='utf-8-sig').replace('\r\n','\n').encode('utf-8'))
    dst.writestr('Web/screen_layout.rb', (ROOT / 'patches/screen_layout.rb').read_bytes())
with zipfile.ZipFile(SAVES) as src:
    saves = {i.filename: base64.b64encode(src.read(i)).decode('ascii') for i in src.infolist() if not i.is_dir()}
(OUT / 'saves.json').write_text(json.dumps(saves), encoding='utf-8')
with zipfile.ZipFile(OUT / 'audit.mkxpz') as archive:
    assert archive.testzip() is None
assert before == [sha256(SOURCE), sha256(SAVES)]
(OUT / 'fixture.json').write_text(json.dumps({'sourceSha256': before[0], 'savesSha256': before[1], 'sourceUnchanged': True, 'crcVerified': True, 'changedEntries': ['Data/ScriptsWeb.rvdata','mkxp.json','Fonts/*','Web/text_shadow.rb','Web/screen_layout.rb'], 'displayConfig':config, 'saveFiles': list(saves)}, ensure_ascii=False, indent=2), encoding='utf-8')
print('로컬 시험 번들 CRC 및 원본 해시 보존 확인')
