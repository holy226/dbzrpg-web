"""웹판에 한 번에 넣는 합본 ZIP을 만든다. 게임 자료라 local/ 밖으로 내보내지 않는다.

사용: python tools/build_web_zip.py
기존 웹용 묶음에서 그 뒤 바뀐 보정 스크립트(글꼴, 인코딩)만 지금 것으로 바꾼다. 화면 패치는 웹판이 가져올 때 넣는다.
"""
from pathlib import Path
import sys
import zipfile
import zlib

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT.parent / 'rpg-web/local/runner/aeth/aetherion.mkxpz'
OUTPUT = ROOT / 'local/native/DBZ-RPG-WEB.zip'
SCRIPTS = 'Data/ScriptsWeb.rvdata'
EMBEDDED = {b'Web_EasyConv': 'easy_conv.rb', b'Web_Ini_File': 'ini_file.rb', b'Web_Hn_Rg_Bitmap': 'bitmap.rb',
            b'Web_HnDebugWindow': 'debug_window.rb', b'Web_Font': 'font.rb'}
PLAIN = {'Web/encoding.rb': 'encoding.rb', 'Web/legacy_numeric.rb': 'legacy_numeric.rb'}


def patch(name):
    return (ROOT / 'patches' / name).read_bytes().removeprefix(b'\xef\xbb\xbf').replace(b'\r\n', b'\n')


def read_int(data, at):
    """Marshal 정수. 문자열 길이만 읽으므로 음수는 다루지 않는다."""
    head = data[at]
    if head == 0:
        return 0, at + 1
    if 1 <= head <= 4:
        return int.from_bytes(data[at + 1:at + 1 + head], 'little'), at + 1 + head
    if 5 < head < 128:
        return head - 5, at + 1
    raise ValueError('예상하지 못한 Marshal 길이')


def write_int(value):
    if value == 0:
        return b'\0'
    if value < 123:
        return bytes([value + 5])
    size = (value.bit_length() + 7) // 8
    return bytes([size]) + value.to_bytes(size, 'little')


def replace_script(data, name, source):
    label = b'"' + write_int(len(name)) + name
    if data.count(label) != 1:
        raise ValueError('스크립트를 하나만 찾지 못함: ' + name.decode())
    at = data.index(label) + len(label)
    # 이름과 본문 사이에는 인코딩 표시가 있을 수 있다.
    start = data.index(b'"', at)
    if start - at > 8:
        raise ValueError('스크립트 본문 자리가 바뀜: ' + name.decode())
    size, body = read_int(data, start + 1)
    zlib.decompress(data[body:body + size])
    packed = zlib.compress(source)
    return data[:start + 1] + write_int(len(packed)) + packed + data[body + size:]


def build():
    work = OUTPUT.with_suffix('.part')
    with zipfile.ZipFile(SOURCE) as source, zipfile.ZipFile(work, 'w') as output:
        for info in source.infolist():
            data = source.read(info)
            if info.filename == SCRIPTS:
                for name, path in EMBEDDED.items():
                    data = replace_script(data, name, patch(path))
            elif info.filename in PLAIN:
                data = patch(PLAIN[info.filename])
            entry = zipfile.ZipInfo(info.filename, (2026, 1, 1, 0, 0, 0))
            output.writestr(entry, data)
    work.replace(OUTPUT)
    print('%s %d바이트' % (OUTPUT.name, OUTPUT.stat().st_size))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    build()
