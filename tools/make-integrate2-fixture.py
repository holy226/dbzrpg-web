"""옛 번들에 화면 순회 계측만 넣어 앱의 자동 이전까지 시험한다."""
import base64
import json
import shutil
import zipfile
import zlib
from pathlib import Path
from phase1_build import marshal_load, marshal_dump, sha256

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'local/feedback/integrate2'
SOURCE = ROOT.parent / 'rpg-web/local/runner/aeth/aetherion.mkxpz'
SAVES = ROOT.parent / 'rpg-web/local/feedback/phase2-final/saves.zip'
OUT.mkdir(parents=True, exist_ok=True)
before = [sha256(SOURCE), sha256(SAVES)]
with zipfile.ZipFile(SOURCE) as src, zipfile.ZipFile(OUT / 'audit.mkxpz', 'w') as dst:
    for info in src.infolist():
        if info.filename == 'Data/ScriptsWeb.rvdata':
            scripts = marshal_load(src.read(info))
            index = next(i for i, entry in enumerate(scripts) if entry[1] == b'Main')
            probe = (ROOT / 'tools/screen-audit-probe.rb').read_bytes()
            scripts.insert(index, [0x5341, b'Web_ScreenAudit', zlib.compress(probe)])
            dst.writestr(info, marshal_dump(scripts))
        else:
            with src.open(info) as source, dst.open(info, 'w') as target:
                shutil.copyfileobj(source, target, 1024 * 1024)
with zipfile.ZipFile(SAVES) as archive:
    saves = {entry.filename: base64.b64encode(archive.read(entry)).decode('ascii')
             for entry in archive.infolist() if not entry.is_dir()}
(OUT / 'saves.json').write_text(json.dumps(saves), encoding='utf-8')
with zipfile.ZipFile(OUT / 'audit.mkxpz') as archive:
    assert archive.testzip() is None
assert before == [sha256(SOURCE), sha256(SAVES)]
(OUT / 'fixture.json').write_text(json.dumps({'sourceSha256': before[0], 'savesSha256': before[1],
    'sourceUnchanged': True, 'crcVerified': True, 'changedEntries': ['Data/ScriptsWeb.rvdata']}, indent=2), encoding='utf-8')
print('계측 복사본 CRC 및 원본 해시 보존 확인')
