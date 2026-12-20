"""합본 ZIP에서 최상위 폴더만 벗긴 시험용 묶음을 만든다. 선택한 탐침 루비는 시험 묶음의 Main 앞에만 넣는다."""
from pathlib import Path
import sys
import zipfile
import zlib

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_native_zip as native  # noqa: E402

source, output = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
if not output.is_relative_to((native.ROOT / 'local').resolve()):
    raise SystemExit('시험 묶음은 local/ 아래에만 둔다')
with zipfile.ZipFile(source) as archive, zipfile.ZipFile(output, 'w', compression=zipfile.ZIP_STORED) as target:
    for info in archive.infolist():
        name, body = info.filename[len(native.TOP) + 1:], archive.read(info)
        if name.endswith('.exe'):
            continue
        if name == 'Game.rgss2a' and len(sys.argv) > 3:
            entries = native.read_archive(body)
            scripts = native.marshal_load(entries['Data/Scripts.rvdata'])
            main = next(i for i, entry in enumerate(scripts) if entry[1] == b'Main')
            scripts.insert(main, [0x575009, b'Probe', zlib.compress(Path(sys.argv[3]).read_bytes())])
            entries['Data/Scripts.rvdata'] = native.marshal_dump(scripts)
            body = native.write_archive(entries)
        target.writestr(zipfile.ZipInfo(name, (2026, 12, 20, 0, 0, 0)), body)
    # 앱에서는 세이브가 Game.ini 옆에 놓인다. 시험용 세이브도 같은 자리에 넣는다.
    for save in sorted((native.ROOT / 'local/native/saves').glob('*')):
        target.write(save, save.name)
print('시험 묶음', output.stat().st_size)
