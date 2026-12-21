"""원본 게임 ZIP과 한글패치를 합쳐 아이폰 앱(mkxp-z 계열)에 넣을 표준 VX 게임 ZIP을 만든다.

입력은 읽기만 하고 결과는 local/ 아래에만 둔다. 게임 자료는 저장소나 배포에 넣지 않는다.
"""
import argparse
import io
import json
from pathlib import Path
import re
import struct
import sys
import time
import unicodedata
import zipfile
import zlib

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from phase1_build import ROOT, REPLACEMENTS, font_substitutions, marshal_dump, marshal_load, safe_name, sha256  # noqa: E402

SOURCE_LOCAL = ROOT.parent / 'rpg-web' / 'local'
TITLE = 'DBZ RPG KR'
TOP = 'DBZ-RPG-KR'
CARD_HIGH = 'Hires/Graphics/Pictures/カード関係.png'
CARD_PATH = 'Graphics/Pictures/カード関係.png'
BADGE_HIGH = 'Hires/Graphics/Pictures/web_status_badge.png'
MARK = b'# encoding: UTF-8\n'
# 웹 전용인 performance(측정 출력)와 title_return(페이지 새로고침)은 넣지 않는다. 순서는 웹판과 같다.
PATCHES = ['encoding', 'legacy_numeric', 'text_shadow', 'data_cache', 'screen_layout', 'image_text', 'message_spacing',
           'kanji_text', 'text_refinements', 'card_art', 'text_bounds', 'text_copy_bounds', 'battle_number_background',
           'status_badge', 'message_layout', 'battle_selection_layout',
           'uniform_text', 'option_defaults', 'autosave_menu', 'method_split']
LIVE = MARK + '''# 실행 환경이 $RGSS_SCRIPTS의 본문을 실제로 실행하는지 다음 칸으로 확인한다.
$web_boot_live = false
begin
  $RGSS_SCRIPTS[1][3] = "# encoding: UTF-8\\n$web_boot_live = true\\n"
rescue StandardError
  nil
end
'''.encode('utf-8')
SLOT = MARK + b'$web_boot_live ||= false\n'


# ---- RGSSAD v1 ----

class Keystream:
    """key(n+1)=key(n)*7+3을 한꺼번에 계산한다. key(n)=7^n*key(0)+(7^n-1)/2 (mod 2^32)."""
    def __init__(self, words):
        power = np.full(words + 1, 7, dtype=np.uint64)
        power[0] = 1
        np.multiply.accumulate(power, out=power)
        self.mul = (power & np.uint64(0xffffffff)).astype(np.uint32)
        self.add = (((power - np.uint64(1)) >> np.uint64(1)) & np.uint64(0xffffffff)).astype(np.uint32)

    def crypt(self, body, key):
        size = len(body)
        words = (size + 3) // 4
        if words >= len(self.mul):
            self.__init__(words * 2)
        data = np.frombuffer(bytes(body) + b'\0' * (words * 4 - size), dtype='<u4')
        return (data ^ (self.mul[:words] * np.uint32(key) + self.add[:words])).tobytes()[:size]


STREAM = Keystream(1 << 20)


def advance(key):
    return (key * 7 + 3) & 0xffffffff


def crypt_name(raw, key):
    out = bytearray()
    for c in raw:
        out.append(c ^ (key & 255))
        key = advance(key)
    return bytes(out), key


def read_archive(data):
    """{이름: 내용}. 이름은 / 로 바꾸고 NFC로 확인한다."""
    if data[:8] != b'RGSSAD\x00\x01':
        raise ValueError('Expected RGSSAD v1')
    result, pos, key = {}, 8, 0xDEADCAFE
    while pos < len(data):
        length = struct.unpack_from('<I', data, pos)[0] ^ key
        key = advance(key)
        pos += 4
        if length > 4096 or pos + length + 4 > len(data):
            raise ValueError('Invalid RGSSAD name')
        raw, key = crypt_name(data[pos:pos + length], key)
        pos += length
        name = safe_name(raw.decode('utf-8'))
        size = struct.unpack_from('<I', data, pos)[0] ^ key
        key = advance(key)
        pos += 4
        if pos + size > len(data):
            raise ValueError('Truncated RGSSAD body')
        if name in result:
            raise ValueError('Duplicate entry: ' + name)
        result[name] = STREAM.crypt(data[pos:pos + size], key)
        pos += size
    return result


def write_archive(entries):
    out, key = [b'RGSSAD\x00\x01'], 0xDEADCAFE
    for name, body in entries.items():
        raw = name.replace('/', '\\').encode('utf-8')
        out.append(struct.pack('<I', len(raw) ^ key))
        key = advance(key)
        hidden, key = crypt_name(raw, key)
        out.append(hidden)
        out.append(struct.pack('<I', len(body) ^ key))
        key = advance(key)
        out.append(STREAM.crypt(body, key))
    return b''.join(out)


# ---- 스크립트 ----

def patch_text(name):
    text = (ROOT / 'patches' / (name + '.rb')).read_text(encoding='utf-8-sig').replace('\r\n', '\n')
    if not text.startswith('# encoding: UTF-8\n'):
        raise ValueError('Patch needs encoding comment: ' + name)
    return text if text.endswith('\n') else text + '\n'


def boot_source(version):
    template = patch_text('native_boot')
    if template.count('#@PATCHES@\n') != 1 or template.count('@VERSION@') != 1:
        raise ValueError('Unexpected boot template')
    blocks = []
    for name in PATCHES:
        text, end = patch_text(name), 'WEB_PATCH_' + name.upper()
        if any(line.strip() == end for line in text.split('\n')):
            raise ValueError('Heredoc collision: ' + name)
        blocks.append("WebBoot.add('%s', <<'%s')\n%s%s\n" % (name, end, text, end))
    return template.replace('@VERSION@', version).replace('#@PATCHES@\n', ''.join(blocks)).encode('utf-8')


def native_scripts(data, version):
    scripts = marshal_load(data)
    if len(scripts) != 174 or scripts[172][1] != b'Main':
        raise ValueError('Unexpected script layout; expected Ver1.072 Korean patch')
    result = [[0x575001, b'Web_Live', LIVE], [0x575002, b'Web_Slot', SLOT], [0x575003, b'Web_Boot', boot_source(version)]]
    opening = guards = 0
    for index, (number, name, packed) in enumerate(scripts):
        if index in REPLACEMENTS:
            title, patch = REPLACEMENTS[index]
            if name != title.encode('utf-8'):
                raise ValueError('Unexpected script at index ' + str(index))
            name, source = ('Web_' + title).encode(), patch_text(patch[:-3]).encode('utf-8')
        else:
            source = zlib.decompress(packed)
            source.decode('utf-8')
            # 앱 엔진은 실행 직전에 문자열의 인코딩 표시를 지운다. 첫 줄 선언만 한글·일본어 리터럴을 지켜 준다.
            if source.strip():
                source = MARK + source
            if b'$rx_top_event_before_title = true' in source:
                opening += 1
                source += b'\n# title return skips the opening map\n$rx_top_event_before_title = false if $web_boot_count.to_i > 0\n'
            if name == b'Cache':
                guards += 1
                source += b'\n' + patch_text('native_asset_guard').encode('utf-8')
        result.append([number, name, source])
    if opening != 1 or guards != 1:
        raise ValueError('Opening or Cache script not found')
    return marshal_dump([[number, name, zlib.compress(source, 9)] for number, name, source in result]), result


# 앱이 루비 버전을 고르는 규칙(공개 원본에서 확인)에 맞는지 검사한다. 원문 전체를 보므로 실제 판정보다 엄격하다.
MODERN = [r'&\.', r'(?<![.:\w])def[ \t]+(?!\w+=)\w+(?:\([^)]*\))?[ \t]*=[ \t]*(?!\()\S', r'\{\s*[^}]*\b_[1-9]\b',
          r'\b\w+:\s*[,)]', r'\.except\s*\(', r'\.filter_map\b', r'\.then\s*\{\s*\|', r'<<~', r'%[iI][^\w\s]',
          r'(?<=[\w)\]"\'`])\.\.\.?[ \t]*[\]);]', r'frozen_string_literal:\s*true']


def code_only(source):
    """주석, 문자열, 비치환 heredoc 본문을 뺀 근사 코드."""
    text = re.sub(r"<<'(\w+)'.*?\n.*?^\1$", '""', source, flags=re.S | re.M)
    text = re.sub(r'^=begin\b.*?^=end\b[^\n]*', '', text, flags=re.S | re.M)
    text = re.sub(r'"(?:\\.|[^"\\\n])*"|\'(?:\\.|[^\'\\\n])*\'', '""', text)
    return re.sub(r'#[^\n]*', '', text)


def ruby_profile(sections):
    modern, calls = [], []
    for _, name, source in sections:
        code = code_only(source.decode('utf-8').replace('\r\n', '\n'))
        for pattern in MODERN:
            modern += [(name.decode('utf-8'), m.group(0)[:40]) for m in re.finditer(pattern, code, flags=re.M)]
        calls += [name.decode('utf-8') for _ in re.finditer(r'\.force_encoding\b|\.prepend\b', code)]
    return modern, calls


# ---- 설정 ----

def game_ini():
    return ('[Game]\r\nLibrary=RGSS202J.dll\r\nScripts=Data\\Scripts.rvdata\r\nTitle=%s\r\n' % TITLE).encode('ascii')


def mkxp_config():
    return {'rgssVersion': 2, 'syntaxTransform': 2, 'defScreenW': 640, 'defScreenH': 480, 'windowTitle': TITLE,
            'fixedAspectRatio': True, 'smoothScaling': 1, 'smoothScalingDown': 1, 'fontKerning': False,
            'enableHires': True, 'textureScalingFactor': 2.0, 'framebufferScalingFactor': 2.0, 'atlasScalingFactor': 2.0,
            'fontSub': font_substitutions()}


def controls():
    """Empo용 화면 버튼. 게임이 쓰는 키만 크게 두고 타이틀은 길게 눌러야 동작한다."""
    def button(label, key, x, y, size, opacity=0.9):
        return {'label': label, 'key': key, 'x': x, 'y': y, 'size': size, 'opacity': opacity}
    return {'version': 1, 'touch': {
        'portrait': {'dpad': {'x': 0.22, 'y': 0.56, 'size': 170, 'opacity': 0.9}, 'buttons': [
            button('결정', 'KeyZ', 0.86, 0.48, 76), button('취소', 'KeyX', 0.66, 0.62, 66),
            button('정보', 'KeyA', 0.86, 0.72, 54), button('대시', 'ShiftLeft', 0.66, 0.82, 50),
            button('이전', 'KeyQ', 0.10, 0.18, 50), button('다음', 'KeyW', 0.28, 0.18, 50),
            button('전환', 'KeyS', 0.72, 0.18, 46, 0.7), button('보조', 'KeyD', 0.90, 0.18, 46, 0.7),
            button('타이틀', 'F7', 0.50, 0.94, 44, 0.45)]},
        'landscape': {'dpad': {'x': 0.11, 'y': 0.66, 'size': 160, 'opacity': 0.8}, 'buttons': [
            button('결정', 'KeyZ', 0.94, 0.58, 72), button('취소', 'KeyX', 0.86, 0.80, 62),
            button('정보', 'KeyA', 0.95, 0.86, 50, 0.8), button('대시', 'ShiftLeft', 0.86, 0.50, 48, 0.8),
            button('이전', 'KeyQ', 0.05, 0.22, 48, 0.8), button('다음', 'KeyW', 0.14, 0.22, 48, 0.8),
            button('전환', 'KeyS', 0.87, 0.22, 44, 0.6), button('보조', 'KeyD', 0.95, 0.22, 44, 0.6),
            button('타이틀', 'F7', 0.05, 0.06, 40, 0.4)]}}}


# ---- 카드 ----

def split_card(high, size):
    """웹판 시트(2w × 2h+68)를 정확히 두 배인 카드 시트와 배지 줄로 나눈다.

    앱 엔진은 Hires 그림을 원본과의 크기 비율로 겹치므로 두 배가 아니면 카드가 세로로 밀린다.
    """
    with Image.open(io.BytesIO(high)) as image:
        image.load()
        sheet = image.convert('RGBA')
    width, height = size[0] * 2, size[1] * 2
    if sheet.size != (width, height + 68):
        raise ValueError('Card sheet size mismatch')
    result = []
    for box in ((0, 0, width, height), (0, height, width, height + 68)):
        out = io.BytesIO()
        sheet.crop(box).save(out, 'PNG', optimize=True)
        result.append(out.getvalue())
    return result


# ---- 조립 ----

def zip_entry(archive, wanted):
    """ZIP 항목 이름을 찾는다. 이름은 NFC로 비교한다."""
    for info in archive.infolist():
        if unicodedata.normalize('NFC', info.filename) == wanted:
            return info
    raise ValueError('Missing in ZIP: ' + wanted)


def verified_patch_file(patch_zip, folder, name):
    """비밀번호 없이 ZIP 목록의 크기와 CRC로 이미 풀어 둔 파일이 같은지 확인한다."""
    info = zip_entry(patch_zip, name)
    data = (folder / name).read_bytes()
    if len(data) != info.file_size or zlib.crc32(data) != info.CRC:
        raise ValueError('Extracted patch file differs from ZIP: ' + name)
    return data


def merge(korean, japanese):
    """한글판이 우선이고, 한글판에 없는 원본 파일만 더한다(대소문자 무시)."""
    result = {name: body for name, body in korean.items() if not name.lower().endswith(('.exe', '.dll'))}
    folded = {name.lower() for name in result}
    if len(folded) != len(result):
        raise ValueError('Case collision in Korean archive')
    added = []
    for name, body in japanese.items():
        if name.lower() in folded or name.lower().endswith(('.exe', '.dll')) or not name.startswith('Graphics/'):
            continue
        folded.add(name.lower())
        result[name] = body
        added.append(name)
    return result, added


def build(original_zip, patch_zip, kopatch, card, output, version):
    output = output.resolve()
    if not output.is_relative_to((ROOT / 'local').resolve()):
        raise ValueError('Game output must be under local/')
    before = {p.name: sha256(p) for p in (original_zip, patch_zip)}
    with zipfile.ZipFile(patch_zip) as archive:
        korean = read_archive(verified_patch_file(archive, kopatch, 'Game.rgss2a'))
    files = {}
    with zipfile.ZipFile(original_zip) as archive:
        names = [i for i in archive.infolist() if not i.is_dir()]
        prefix = names[0].filename.split('/', 1)[0] + '/'
        # 내용은 읽을 때 zipfile이 CRC를 검사한다.
        japanese = read_archive(archive.read(prefix + 'Game.rgss2a'))
        for info in names:
            name = safe_name(info.filename[len(prefix):])
            if unicodedata.normalize('NFC', name) != name:
                raise ValueError('Name is not NFC: ' + name)
            if name.startswith('Graphics/') and name not in japanese:
                japanese[name] = archive.read(info)
            elif name.startswith(('Audio/', 'Fonts/')) or name == 'Game.exe':
                files[name] = archive.read(info)
    # 공통 이벤트가 ME 폴더에서 찾지만 원본에는 SE 폴더에만 있는 곡이다.
    files['Audio/ME/GBZ3 仲間加入.ogg'] = files['Audio/SE/GBZ3 仲間加入.ogg']
    merged, added = merge(korean, japanese)
    scripts, sections = native_scripts(korean['Data/Scripts.rvdata'], version)
    modern, calls = ruby_profile(sections)
    if len(modern) >= 3 or any(hit[1].startswith(('<<~', '%i', '%I')) for hit in modern) or 'Web_Boot' not in calls:
        raise ValueError('App would pick the wrong Ruby: ' + repr((modern[:10], calls[:5])))
    merged['Data/Scripts.rvdata'] = scripts
    high = card.read_bytes()
    size = struct.unpack('>II', merged[CARD_PATH][16:24])
    merged[CARD_HIGH], merged[BADGE_HIGH] = split_card(high, size)
    for name in merged:
        if unicodedata.normalize('NFC', name) != name:
            raise ValueError('Name is not NFC: ' + name)
    files['Game.rgss2a'] = write_archive(merged)
    # 구버전 앱은 묶음 안의 스크립트를 보지 못해 루비 1.8을 고른다. 같은 내용을 바깥에도 둔다.
    files['Data/Scripts.rvdata'] = scripts
    files['Game.ini'] = game_ini()
    files['mkxp.json'] = json.dumps(mkxp_config(), ensure_ascii=False, indent=2).encode('utf-8')
    files['controls.json'] = json.dumps(controls(), ensure_ascii=False, indent=2).encode('utf-8')
    files['Fonts/NotoSansKR-Regular.ttf'] = (ROOT / 'app/public/fonts/NotoSansKR-Regular.ttf').read_bytes()
    files['Fonts/OFL-NotoSansKR.txt'] = (ROOT / 'app/public/licenses/OFL-NotoSansKR.txt').read_bytes()
    output.parent.mkdir(parents=True, exist_ok=True)
    temp = output.with_suffix('.building')
    with zipfile.ZipFile(temp, 'w', compression=zipfile.ZIP_STORED) as archive:
        for name, body in sorted(files.items()):
            info = zipfile.ZipInfo(TOP + '/' + name, (2026, 12, 20, 0, 0, 0))
            info.external_attr = 0o100644 << 16
            archive.writestr(info, body)
    # 결과를 처음부터 다시 읽어 모든 항목을 원본과 대조한다.
    with zipfile.ZipFile(temp) as archive:
        if archive.testzip():
            raise ValueError('ZIP CRC failure')
        if {i.filename[len(TOP) + 1:] for i in archive.infolist()} != set(files):
            raise ValueError('ZIP entry mismatch')
        again = read_archive(archive.read(TOP + '/Game.rgss2a'))
        if archive.read(TOP + '/Data/Scripts.rvdata') != again['Data/Scripts.rvdata']:
            raise ValueError('Loose scripts differ from archive')
        if list(again) != list(merged) or any(again[name] != body for name, body in merged.items()):
            raise ValueError('Archive round trip mismatch')
        changed = [name for name, body in korean.items() if again.get(name) != body]
        if sorted(changed) != ['Data/Scripts.rvdata'] + sorted(n for n in korean if n.lower().endswith(('.exe', '.dll'))):
            raise ValueError('Unexpected change in Korean data: ' + repr(changed))
    if {p.name: sha256(p) for p in (original_zip, patch_zip)} != before:
        raise ValueError('Input changed during build')
    temp.replace(output)
    return {'output': str(output), 'version': version, 'bytes': output.stat().st_size, 'sha256': sha256(output),
            'zip_entries': len(files), 'archive_entries': len(merged), 'korean_entries': len(korean),
            'added_from_original': len(added), 'dropped': sorted(n for n in korean if n not in merged),
            'audio': sum(n.startswith('Audio/') for n in files), 'scripts': len(sections),
            'ruby_tokens': {'modern': modern, 'calls': sorted(set(calls))}, 'round_trip': 'passed', 'inputs_unchanged': True}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--original', type=Path, default=ROOT.parent / 'DragonBallZ_RPG_Ver1.072.zip')
    parser.add_argument('--patch', type=Path, default=ROOT.parent / '드래곤볼Z RPG 1.072 한국어화 패치_250605(완전 한글판+패미컴 컬러 Ver).zip')
    parser.add_argument('--kopatch', type=Path, default=SOURCE_LOCAL / 'kopatch')
    parser.add_argument('--card', type=Path, default=ROOT / 'local/native/card-high.png')
    parser.add_argument('--output', type=Path, default=ROOT / 'local/native/DBZ-RPG-KR.zip')
    parser.add_argument('--version', default='1.1.0')
    args = parser.parse_args()
    started = time.time()
    result = build(args.original, args.patch, args.kopatch, args.card, args.output, args.version)
    result['seconds'] = round(time.time() - started, 1)
    args.output.with_suffix('.json').write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
    sys.stdout.reconfigure(encoding='utf-8')
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
