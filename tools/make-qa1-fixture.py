"""원본 번들의 로컬 복사본에 QA 계측만 삽입한다."""
import json
import shutil
import zipfile
import zlib
from pathlib import Path
from phase1_build import marshal_load, marshal_dump, sha256

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'local/feedback/qa1'
SOURCE = ROOT.parent / 'rpg-web/local/runner/aeth/aetherion.mkxpz'
OUT.mkdir(parents=True, exist_ok=True)
before = sha256(SOURCE)
with zipfile.ZipFile(SOURCE) as src, zipfile.ZipFile(OUT / 'qa1.mkxpz', 'w') as dst:
    for info in src.infolist():
        if info.filename == 'Data/ScriptsWeb.rvdata':
            scripts = marshal_load(src.read(info))
            index = next(i for i, entry in enumerate(scripts) if entry[1] == b'Main')
            scripts.insert(index, [0x5141, b'Web_QA1', zlib.compress((ROOT / 'tools/qa1-probe.rb').read_bytes())])
            dst.writestr(info, marshal_dump(scripts))
        else:
            with src.open(info) as source, dst.open(info, 'w') as target:
                shutil.copyfileobj(source, target, 1024 * 1024)
assert before == sha256(SOURCE)
(OUT / 'fixture.json').write_text(json.dumps({'sourceSha256': before, 'sourceUnchanged': True}, indent=2), encoding='utf-8')
print('QA 복사본 생성 및 원본 해시 보존 확인')
