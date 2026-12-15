"""원본은 읽기만 하고 local/에 계측 묶음·ZIP 오프셋·저장 복원 자료를 만든다."""
import argparse
import base64
import json
from pathlib import Path
import shutil
import struct
import zipfile
import zlib

from phase1_build import marshal_load, marshal_dump, safe_name, sha256

ROOT = Path(__file__).resolve().parents[1]
SOURCE_ROOT = ROOT.parent / 'rpg-web'


def make_fixture(source, output, saves_source):
    source, output, saves_source = (Path(p).resolve() for p in (source, output, saves_source))
    temporary = output.with_suffix('.building.mkxpz').resolve()
    index_path = (output.parent / 'entries.json').resolve()
    saves_path = (output.parent / 'saves.json').resolve()
    targets = [output, temporary, index_path, saves_path]
    local = (ROOT / 'local').resolve()

    def same_file(left, right):
        # 기존 하드링크도 같은 입력을 가리키므로 문자열 비교만으로 허용하지 않는다.
        return left == right or (left.exists() and right.exists() and left.samefile(right))

    for i, target in enumerate(targets):
        if not target.is_relative_to(local):
            raise ValueError('Output artifacts must be under this workspace local/')
        if any(same_file(target, original) for original in (source, saves_source)):
            raise ValueError('Output artifacts must not overwrite input')
        if any(same_file(target, earlier) for earlier in targets[:i]):
            raise ValueError('Output artifacts must use distinct paths')
    # 모든 출력·입력의 분리를 확인하기 전에는 디렉터리나 임시 파일도 만들지 않는다.
    output.parent.mkdir(parents=True, exist_ok=True)
    before = sha256(source)
    source_saves_hash = sha256(saves_source)
    probe = (ROOT / 'tools/loading-probe.rb').read_bytes()
    probe.decode('utf-8')
    changed = []
    with zipfile.ZipFile(source) as original, zipfile.ZipFile(temporary, 'w', allowZip64=True) as target:
        target.comment = original.comment
        names = [info.filename for info in original.infolist()]
        if names.count('Data/ScriptsWeb.rvdata') != 1:
            raise ValueError('Expected one Data/ScriptsWeb.rvdata')
        for info in original.infolist():
            safe_name(info.filename.rstrip('/'))
            if info.filename == 'Data/ScriptsWeb.rvdata':
                scripts = marshal_load(original.read(info))
                mains = [i for i, script in enumerate(scripts) if script[1] == b'Main']
                if len(mains) != 1 or any(script[1] == b'Web_LoadingProbe' for script in scripts):
                    raise ValueError('Unexpected or already instrumented ScriptsWeb layout')
                scripts.insert(mains[0], [0x575010, b'Web_LoadingProbe', zlib.compress(probe)])
                patched = marshal_dump(scripts)
                # 원래 각 스크립트의 ID·이름·압축 소스 바이트가 동일한지 검사한다.
                restored = marshal_load(patched)
                del restored[mains[0]]
                if restored != marshal_load(original.read(info)):
                    raise ValueError('Existing script bytes changed')
                target.writestr(info, patched)
                changed.append(info.filename)
            else:
                # 큰 게임 자료를 Python 메모리에 모두 올리지 않고 스트림으로 복사한다.
                with original.open(info) as src, target.open(info, 'w') as dst:
                    shutil.copyfileobj(src, dst, 1024 * 1024)
    entries = []
    with zipfile.ZipFile(source) as original, zipfile.ZipFile(temporary) as fixture, temporary.open('rb') as raw:
        if original.namelist() != fixture.namelist():
            raise ValueError('Entry order changed')
        for source_info, info in zip(original.infolist(), fixture.infolist()):
            if info.filename not in changed and (source_info.CRC, source_info.file_size, source_info.compress_type) != (info.CRC, info.file_size, info.compress_type):
                raise ValueError('Unmodified entry metadata changed: ' + info.filename)
            raw.seek(info.header_offset)
            header = raw.read(30)
            if header[:4] != b'PK\x03\x04':
                raise ValueError('Invalid local ZIP header')
            name_bytes, extra_bytes = struct.unpack_from('<HH', header, 26)
            offset = info.header_offset + 30 + name_bytes + extra_bytes
            entries.append({'path': info.filename, 'offset': offset, 'end': offset + info.compress_size,
                            'size': info.file_size, 'compressedSize': info.compress_size,
                            'method': info.compress_type, 'crc32': '%08x' % info.CRC})
        bad = fixture.testzip()
        if bad:
            raise ValueError('Fixture CRC mismatch: ' + bad)
    if sha256(source) != before or sha256(saves_source) != source_saves_hash:
        raise ValueError('Read-only source changed during build')
    temporary.replace(output)
    saves = {}
    with zipfile.ZipFile(saves_source) as archive:
        for info in archive.infolist():
            if info.is_dir():
                continue
            path = safe_name(info.filename)
            if not path.startswith('saves/mkxp-z/'):
                raise ValueError('Unexpected save path: ' + path)
            saves[path] = base64.b64encode(archive.read(info)).decode('ascii')
    index_path.write_text(json.dumps({'sourceSha256': before, 'fixtureSha256': sha256(output),
                                    'fixtureBytes': output.stat().st_size, 'changedEntries': changed,
                                    'entries': entries}, ensure_ascii=False, indent=2), encoding='utf-8')
    saves_path.write_text(json.dumps(saves, ensure_ascii=False, indent=2), encoding='utf-8')
    result = {'fixture': str(output), 'entries': str(index_path), 'saves': str(saves_path),
              'entryCount': len(entries), 'saveCount': len(saves), 'sourceUnchanged': True,
              'existingScriptsUnchanged': True, 'crcVerified': True}
    print(json.dumps(result, ensure_ascii=True, indent=2))
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=SOURCE_ROOT / 'local/runner/aeth/aetherion.mkxpz')
    parser.add_argument('--output', type=Path, default=ROOT / 'local/feedback/lane-loading/fixture.mkxpz')
    parser.add_argument('--saves', type=Path, default=SOURCE_ROOT / 'local/feedback/phase2-final/saves.zip')
    args = parser.parse_args()
    make_fixture(args.source, args.output, args.saves)
