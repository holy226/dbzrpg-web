"""기존 스크립트를 보존한 로컬 전용 GC 시험 번들을 만든다."""
from pathlib import Path
import zipfile
import zlib
import shutil
from phase1_build import marshal_load, marshal_dump

ROOT = Path(__file__).resolve().parents[1]
source = ROOT.parent/'rpg-web/local/runner/aeth/aetherion.mkxpz'
output = ROOT/'local/feedback/lane-hires-images/gc-probe.mkxpz'
with zipfile.ZipFile(source) as before, zipfile.ZipFile(output,'w',allowZip64=True) as after:
    for info in before.infolist():
        if info.filename == 'Data/ScriptsWeb.rvdata':
            data = before.read(info)
            scripts = marshal_load(data)
            index = next(i for i,s in enumerate(scripts) if s[1] == b'Main')
            scripts.insert(index,[0x575020,b'Web_HiresGCProbe',zlib.compress((ROOT/'tools/hires-gc-probe.rb').read_bytes())])
            restored = marshal_load(marshal_dump(scripts))
            del restored[index]
            assert restored == marshal_load(data)
            after.writestr(info,marshal_dump(scripts))
        else:
            with before.open(info) as src, after.open(info,'w') as dst:
                shutil.copyfileobj(src,dst,1048576)
print(output.relative_to(ROOT))
