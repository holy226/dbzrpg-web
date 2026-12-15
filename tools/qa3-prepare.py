"""QA3 원본 좌표·폰트 확인 및 계측 번들 작성. 게임 자료는 local에만 쓴다."""
import base64
import io
import json
import shutil
import zipfile
import zlib
import re
from pathlib import Path
from PIL import Image, ImageDraw
from fontTools.ttLib import TTFont
from phase1_build import marshal_load, marshal_dump, sha256, read_rgssad

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'local/feedback/qa3'
SOURCE = ROOT.parent / 'rpg-web/local/runner/aeth/aetherion.mkxpz'
SAVES = ROOT.parent / 'rpg-web/local/feedback/phase2-final/saves.zip'
LABELS = ['火','亀','神','界','魔','惑',None,'悟','超','造','北','術','怒','無','闘','龍','気','助','防','仙','力','封','命','攻','食']

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    archive = ROOT.parent / 'rpg-web/local/kopatch/Game.rgss2a'
    name = 'Graphics/Pictures/カード関係.png'
    sheet = Image.open(io.BytesIO(dict(read_rgssad(archive, {name}))[name])).convert('RGBA')
    cmap = TTFont(ROOT/'app/public/fonts/NotoSansKR-Regular.ttf').getBestCmap()
    missing = [c for c in LABELS if c and ord(c) not in cmap]
    rows = []
    for i, label in enumerate(LABELS):
        if label is None:
            continue
        tile = sheet.crop((32*i,64,32*i+32,96))
        visible = {rgba for rgba in tile.getdata() if rgba[3]}
        rows.append({'index':i,'rect':[32*i,64,32,32],'label':label,'colors':sorted(visible)})
    (OUT/'inventory.json').write_text(json.dumps({'sheet':name,'regions':rows,'excluded':[6,25], 'fontMissing':missing},ensure_ascii=False,indent=2),encoding='utf8')
    assert not missing, missing
    panel=Image.new('RGB',(800,240),'white'); draw=ImageDraw.Draw(panel)
    for i in range(26):
        x=i%10*80; y=i//10*80
        tile=sheet.crop((32*i,64,32*i+32,96)).resize((64,64))
        panel.paste(tile,(x,y),tile); draw.text((x,y+64),str(i),fill='red')
    panel.save(OUT/'inventory.png')
    hashes = [sha256(SOURCE), sha256(SAVES)]
    with zipfile.ZipFile(SOURCE) as src, zipfile.ZipFile(OUT/'audit.mkxpz','w') as dst:
        config=json.loads(src.read('mkxp.json'))
        profile_source=(ROOT/'app/src/display-profile.ts').read_text(encoding='utf8')
        aliases=re.findall(r"'([^']*)'",re.search(r'export const fontAliases=\[(.*?)\];',profile_source).group(1))
        existing=[s.split('>')[0] for s in config.get('fontSub',[])]
        config.update(enableHires=True,framebufferScalingFactor=2,textureScalingFactor=2,atlasScalingFactor=2,
                      webDisplayProfile='noto-h2-v3',webTextQuality='high',webTextShadow=False,
                      fontSub=[s+'>Noto Sans KR' for s in dict.fromkeys(existing+aliases) if s and s!='Noto Sans KR'])
        patches=['text_shadow','data_cache','performance','screen_layout','image_text','message_spacing','kanji_text','text_refinements']
        config['preloadScript']=['Web/encoding.rb','Web/legacy_numeric.rb']+['Web/'+s+'.rb' for s in patches]
        for info in src.infolist():
            if info.filename=='mkxp.json' or info.filename.startswith('Fonts/') or info.filename in ['Web/'+s+'.rb' for s in patches]:
                continue
            if info.filename == 'Data/ScriptsWeb.rvdata':
                scripts = marshal_load(src.read(info))
                index = next(i for i,e in enumerate(scripts) if e[1] == b'Main')
                scripts.insert(index,[0x5142,b'Web_QA3',zlib.compress((ROOT/'tools/qa3-probe.rb').read_bytes())])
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
    print('QA3: 24 glyphs, font coverage and unchanged source verified')

if __name__ == '__main__':
    main()
