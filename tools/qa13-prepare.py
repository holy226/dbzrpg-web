"""실제 코어 계측 복사본을 local에만 만든다. 사용자 원본에는 쓰지 않는다."""
import base64,json,shutil,zipfile,zlib,io,os
from pathlib import Path
from PIL import Image
from phase1_build import marshal_load,marshal_dump,sha256,read_rgssad
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'local/feedback/qa13/fixture'
SOURCE=ROOT.parent/'rpg-web/local/runner/aeth/aetherion.mkxpz'
SAVES=ROOT.parent/'rpg-web/local/feedback/phase2-final/saves.zip'
OUT.mkdir(parents=True,exist_ok=True)
hashes=[sha256(SOURCE),sha256(SAVES)]
with zipfile.ZipFile(SOURCE) as src,zipfile.ZipFile(OUT/'audit.mkxpz','w') as dst:
 for info in src.infolist():
  if info.filename=='Data/ScriptsWeb.rvdata':
   scripts=marshal_load(src.read(info));idx=next(i for i,e in enumerate(scripts) if e[1]==b'Main')
   probe=(ROOT/'tools/qa12-selftest.rb').read_text(encoding='utf8')+'\n'+(ROOT/'tools/qa13-selftest.rb').read_text(encoding='utf8')+'\n'+(ROOT/'tools/qa13-probe.rb').read_text(encoding='utf8')
   probe=probe.replace("['before','after']",repr([os.environ.get('QA13_MODE','after')]),1)
   if os.environ.get('QA7_REVISION')=='1':probe=probe.replace("duration=mode=='after' ? 610 : 20","duration=mode=='after' ? 40 : 20")
   scripts.insert(idx,[0x5147,b'Web_QA7',zlib.compress(probe.encode('utf8'))])
   dst.writestr(info,marshal_dump(scripts))
  else:
   with src.open(info) as a,dst.open(info,'w') as b:shutil.copyfileobj(a,b,1024*1024)
with zipfile.ZipFile(SAVES) as src:
 (OUT/'saves.json').write_text(json.dumps({e.filename:base64.b64encode(src.read(e)).decode() for e in src.infolist() if not e.is_dir()}),encoding='utf8')
sheet=dict(read_rgssad(ROOT.parent/'rpg-web/local/kopatch/Game.rgss2a',{'Graphics/Pictures/カード関係.png'}))
Image.open(io.BytesIO(next(iter(sheet.values())))).save(OUT/'source-sheet.png')
assert hashes==[sha256(SOURCE),sha256(SAVES)]
(OUT/'source-hashes.json').write_text(json.dumps(hashes),encoding='utf8')
print('QA13 local fixture ready; sources unchanged')
