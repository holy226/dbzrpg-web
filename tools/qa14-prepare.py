"""원본을 보존하며 실제 코어용 계측 번들과 세이브 복사본을 만든다."""
import base64,json,shutil,zipfile,zlib,os
from pathlib import Path
from phase1_build import marshal_load,marshal_dump,sha256
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/os.environ.get('QA14_FIXTURE','local/feedback/qa14/fixture')
SOURCE=ROOT.parent/'rpg-web/local/runner/aeth/aetherion.mkxpz'
SAVES=ROOT.parent/'rpg-web/local/feedback/phase2-final/saves.zip'
OUT.mkdir(parents=True,exist_ok=True)
hashes=[sha256(SOURCE),sha256(SAVES)]
with zipfile.ZipFile(SOURCE) as src,zipfile.ZipFile(OUT/'audit.mkxpz','w') as dst:
 for info in src.infolist():
  if info.filename=='Data/ScriptsWeb.rvdata':
   scripts=marshal_load(src.read(info));idx=next(i for i,e in enumerate(scripts) if e[1]==b'Main')
   probe=(ROOT/('local/feedback/qa14/reset-probe.rb' if os.environ.get('QA14_PROBE')=='1' else 'tools/qa14-probe.rb')).read_text(encoding='utf-8-sig')
   if os.environ.get('QA14_SKILL')=='1':
    probe=probe.replace('SKILL=false','SKILL=true').replace("CASES=['field','battle','animation','status','message','wait','input-loop','opening']","CASES=['animation']")
   scripts.insert(idx,[0x514e,b'Web_QA14',zlib.compress(probe.encode('utf8'))])
   dst.writestr(info,marshal_dump(scripts))
  else:
   with src.open(info) as a,dst.open(info,'w') as b:shutil.copyfileobj(a,b,1024*1024)
with zipfile.ZipFile(SAVES) as src:
 (OUT/'saves.json').write_text(json.dumps({e.filename:base64.b64encode(src.read(e)).decode() for e in src.infolist() if not e.is_dir()}),encoding='utf8')
assert hashes==[sha256(SOURCE),sha256(SAVES)]
(OUT/'source-hashes.json').write_text(json.dumps(hashes),encoding='utf8')
print('QA14 fixture ready; sources unchanged')
