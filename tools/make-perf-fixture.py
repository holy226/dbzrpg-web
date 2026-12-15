"""성능 비교용 게임 자료는 이 worktree local/에만 생성한다."""
from pathlib import Path
import argparse
import json
import shutil
import zipfile
import zlib
from phase1_build import marshal_load, marshal_dump, sha256

ROOT = Path(__file__).resolve().parents[1]

def make(name, texture, atlas, cache=True):
    if name not in ['B2', 'T1', 'A1', 'TA1', 'final']:
        raise ValueError('허용된 로컬 fixture 이름만 사용할 수 있습니다.')
    source = ROOT.parent / 'rpg-web/local/runner/aeth/aetherion.mkxpz'
    output = ROOT / 'local/feedback/lane-perf' / (name + '.mkxpz')
    output.parent.mkdir(parents=True, exist_ok=True)
    if output.exists():
        raise ValueError('기존 fixture는 덮어쓰지 않습니다.')
    before = sha256(source)
    patches = {n: (ROOT / 'patches' / n).read_bytes() for n in ['text_shadow.rb', 'performance.rb', 'data_cache.rb']}
    patches['performance.rb'] = patches['performance.rb'].replace(b'PROFILE = false', b'PROFILE = true')
    if not cache:
        del patches['data_cache.rb']
    patches['perf_probe.rb'] = (ROOT / 'tools/perf-probe.rb').read_bytes()
    with zipfile.ZipFile(source) as src, zipfile.ZipFile(output, 'w', allowZip64=True) as dst:
        config = json.loads(src.read('mkxp.json'))
        config.update(enableHires=True, framebufferScalingFactor=2, textureScalingFactor=texture, atlasScalingFactor=atlas,
                      webDisplayProfile='noto-h2-v2', webTextQuality='high', webTextShadow=False)
        aliases = set(v.split('>')[0] for v in config.get('fontSub', [])) | {'Galmuri11', 'Galmuri11 Regular', 'Noto Sans KR Regular'}
        config['fontSub'] = [v + '>Noto Sans KR' for v in sorted(aliases)]
        config['preloadScript'] = ['Web/encoding.rb', 'Web/legacy_numeric.rb'] + ['Web/'+n for n in patches if n != 'perf_probe.rb']
        for info in src.infolist():
            if info.filename == 'mkxp.json' or info.filename.startswith('Fonts/') or info.filename in ['Web/'+n for n in patches]:
                continue
            if info.filename == 'Data/ScriptsWeb.rvdata':
                scripts = marshal_load(src.read(info))
                index = next(i for i,s in enumerate(scripts) if s[1] == b'Main')
                scripts.insert(index, [0x575020, b'Web_PerfProbe', zlib.compress(patches['perf_probe.rb'])])
                if cache:
                    scripts.insert(index, [0x575021, b'Web_DataCacheContract', zlib.compress((ROOT/'tools/test-data-cache.rb').read_bytes())])
                dst.writestr(info, marshal_dump(scripts))
            else:
                with src.open(info) as a, dst.open(info, 'w') as b:
                    shutil.copyfileobj(a, b, 1024*1024)
        for name, data in patches.items():
            if name != 'perf_probe.rb':
                dst.writestr('Web/'+name, data)
        dst.writestr('Fonts/NotoSansKR-Regular.ttf', (ROOT/'app/public/fonts/NotoSansKR-Regular.ttf').read_bytes())
        dst.writestr('Fonts/OFL-NotoSansKR.txt', (ROOT/'app/public/licenses/OFL-NotoSansKR.txt').read_bytes())
        dst.writestr('mkxp.json', json.dumps(config))
    with zipfile.ZipFile(output) as check:
        assert check.testzip() is None
    assert before == sha256(source)
    result = {'path':str(output), 'sha256':sha256(output), 'sourceSha256':before, 'config':config, 'sourceUnchanged':True, 'crcVerified':True}
    output.with_suffix('.json').write_text(json.dumps(result, indent=2), encoding='utf-8')
    print(output)

if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('name')
    parser.add_argument('--texture',type=int,default=2,choices=[1,2])
    parser.add_argument('--atlas',type=int,default=2,choices=[1,2])
    parser.add_argument('--no-cache',action='store_true')
    args=parser.parse_args()
    make(args.name,args.texture,args.atlas,not args.no_cache)
