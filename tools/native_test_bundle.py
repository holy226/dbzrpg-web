"""합본 ZIP에서 최상위 폴더만 벗긴 시험용 묶음을 만든다. 선택한 탐침 루비는 시험 묶음의 Main 앞에만 넣는다."""
from pathlib import Path
import sys
import zipfile
import zlib

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_native_zip as native  # noqa: E402

source, output, *options = sys.argv[1:]
source, output = Path(source).resolve(), Path(output).resolve()
# --probe: Main 앞에 넣는 탐침. --before: 시작 코드 맨 앞에 넣어 앱 엔진의 다른 동작을 흉내 내는 시험 코드.
options = dict(zip(options[::2], options[1::2]))
if set(options) - {'--probe', '--before'}:
    raise SystemExit('모르는 선택: ' + repr(sorted(options)))
if not output.is_relative_to((native.ROOT / 'local').resolve()):
    raise SystemExit('시험 묶음은 local/ 아래에만 둔다')


def changed(body):
    """선택한 시험 코드를 스크립트 파일에 넣는다. 묶음 안과 바깥 사본에 똑같이 적용한다."""
    scripts = native.marshal_load(body)
    if '--before' in options:
        boot = next(entry for entry in scripts if entry[1] == b'Web_Boot')
        boot[2] = zlib.compress(Path(options['--before']).read_bytes() + b'\n' + zlib.decompress(boot[2]))
    if '--probe' in options:
        main = next(i for i, entry in enumerate(scripts) if entry[1] == b'Main')
        scripts.insert(main, [0x575009, b'Probe', zlib.compress(Path(options['--probe']).read_bytes())])
    return native.marshal_dump(scripts)


with zipfile.ZipFile(source) as archive, zipfile.ZipFile(output, 'w', compression=zipfile.ZIP_STORED) as target:
    for info in archive.infolist():
        name, body = info.filename[len(native.TOP) + 1:], archive.read(info)
        if name.endswith('.exe'):
            continue
        if name == 'Game.rgss2a' and options:
            entries = native.read_archive(body)
            entries['Data/Scripts.rvdata'] = changed(entries['Data/Scripts.rvdata'])
            body = native.write_archive(entries)
        elif name == 'Data/Scripts.rvdata' and options:
            body = changed(body)
        target.writestr(zipfile.ZipInfo(name, (2026, 12, 20, 0, 0, 0)), body)
    # 앱에서는 세이브가 Game.ini 옆에 놓인다. 시험용 세이브도 같은 자리에 넣는다.
    for save in sorted((native.ROOT / 'local/native/saves').glob('*')):
        target.write(save, save.name)
print('시험 묶음', output.stat().st_size)
