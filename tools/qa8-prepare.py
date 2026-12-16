"""QA8 계측 번들 작성. 게임 자료는 local에만 쓴다."""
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
OUT = ROOT / 'local/feedback/qa8'
SOURCE = ROOT.parent / 'rpg-web/local/runner/aeth/aetherion.mkxpz'
SAVES = ROOT.parent / 'rpg-web/local/feedback/phase2-final/saves.zip'
def inventory():
    # 게임 대사/라벨은 저장소 파일에 복사하지 않고 local 계측 입력으로만 보관한다.
    scripts=ROOT.parent/'rpg-web/local/ko-x/scripts'
    labels=[]
    for f in sorted(scripts.glob('*.rb')):
        if not any(s in f.stem for s in ['Window_','Scene_Title','Scene_Menu','Scene_Shop','Scene_File','Scene_Db_Status','Scene_Db_Card','Vocab']):
            continue
        for line_no,line in enumerate(f.read_text(encoding='utf8').splitlines(),1):
            if line.lstrip().startswith('#'):
                continue
            for label in re.findall(r"[\"']([^\"'\n]*[가-힣][^\"'\n]*)[\"']",line):
                if len(label)<=80 and '#{' not in label:
                    labels.append([f.name+':'+str(line_no),label])
    (OUT/'window-labels.json').write_text(json.dumps(labels,ensure_ascii=False,indent=2),encoding='utf8')
    values=[['window-corpus',c] for c in sorted({c for _,s in labels for c in s})]
    (OUT/'window-labels.rb').write_text('QA8_WINDOW_LABELS = '+json.dumps(values,ensure_ascii=False)+'\n',encoding='utf8')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    inventory()
    hashes = [sha256(SOURCE), sha256(SAVES)]
    with zipfile.ZipFile(SOURCE) as src, zipfile.ZipFile(OUT/'audit.mkxpz','w') as dst:
        config=json.loads(src.read('mkxp.json'))
        profile_source=(ROOT/'app/src/display-profile.ts').read_text(encoding='utf8')
        aliases=re.findall(r"'([^']*)'",re.search(r'export const fontAliases=\[(.*?)\];',profile_source).group(1))
        existing=[s.split('>')[0] for s in config.get('fontSub',[])]
        config.update(enableHires=True,framebufferScalingFactor=2,textureScalingFactor=2,atlasScalingFactor=2,
                      webDisplayProfile='noto-h2-v3',webTextQuality='high',webTextShadow=False,
                      fontSub=[s+'>Noto Sans KR' for s in dict.fromkeys(existing+aliases) if s and s!='Noto Sans KR'])
        patches=['text_shadow','data_cache','performance','screen_layout','image_text','message_spacing','kanji_text','text_refinements','card_art'] + (['text_bounds'] if (ROOT/'patches/text_bounds.rb').exists() else [])
        config['preloadScript']=['Web/encoding.rb','Web/legacy_numeric.rb']+['Web/'+s+'.rb' for s in patches]
        for info in src.infolist():
            if info.filename=='mkxp.json' or info.filename.startswith('Fonts/') or info.filename in ['Web/'+s+'.rb' for s in patches]:
                continue
            if info.filename == 'Data/ScriptsWeb.rvdata':
                scripts = marshal_load(src.read(info))
                index = next(i for i,e in enumerate(scripts) if e[1] == b'Main')
                probe=(OUT/'window-labels.rb').read_bytes()
                probe+=(ROOT/'tools/qa8-font-invariant.rb').read_bytes()
                probe+=(ROOT/'tools/qa8-overflow-proof.rb').read_bytes()
                if '--live' in sys.argv:
                    probe+=b'QA8_LIVE_ONLY = true\n'+(ROOT/'tools/qa8-live.rb').read_bytes()
                probe+=(ROOT/'tools/qa8-probe.rb').read_bytes()
                scripts.insert(index,[0x5142,b'Web_QA8',zlib.compress(probe)])
                dst.writestr(info,marshal_dump(scripts))
            else:
                with src.open(info) as source, dst.open(info,'w') as target:
                    shutil.copyfileobj(source,target,1024*1024)
        for patch in patches:
            dst.writestr('Web/'+patch+'.rb',(ROOT/('patches/'+patch+'.rb')).read_text(encoding='utf8').replace('\r\n','\n'))
        dst.writestr('Fonts/NotoSansKR-Regular.ttf',(ROOT/'app/public/fonts/NotoSansKR-Regular.ttf').read_bytes())
        dst.writestr('Fonts/OFL-NotoSansKR.txt',(ROOT/'app/public/licenses/OFL-NotoSansKR.txt').read_bytes())
        dst.writestr('mkxp.json',json.dumps(config,ensure_ascii=False))
    with zipfile.ZipFile(SAVES) as src:
        saves={e.filename:base64.b64encode(src.read(e)).decode('ascii') for e in src.infolist() if not e.is_dir()}
    (OUT/'saves.json').write_text(json.dumps(saves),encoding='utf8')
    assert hashes == [sha256(SOURCE),sha256(SAVES)]
    (OUT/'fixture.json').write_text(json.dumps({'sourceSha256':hashes[0],'savesSha256':hashes[1],'sourceUnchanged':True}),encoding='utf8')
    print('QA8 fixture ready; sources unchanged')

if __name__ == '__main__':
    main()
