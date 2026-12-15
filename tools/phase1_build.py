"""웹용 패치 묶음 생성. 게임 자료와 생성 결과는 local 아래에만 둔다."""
import argparse
import hashlib
import json
from pathlib import Path
import struct
import zipfile
import zlib

ROOT = Path(__file__).resolve().parents[1]


def safe_name(name):
    name = name.replace('\\', '/')
    if not name or name.startswith('/') or ':' in name or any(p in ('', '.', '..') for p in name.split('/')):
        raise ValueError('Unsafe path: ' + name)
    return name


def read_rgssad(path, wanted=None):
    """RGSSAD v1 순차 읽기. 필요한 항목만 복호화한다."""
    with Path(path).open('rb') as f:
        if f.read(8) != b'RGSSAD\x00\x01':
            raise ValueError('Expected RGSSAD v1')
        key = 0xDEADCAFE
        def advance(k):
            return (k * 7 + 3) & 0xffffffff
        def u32():
            b = f.read(4)
            if len(b) != 4:
                raise ValueError('Truncated RGSSAD')
            return struct.unpack('<I', b)[0]
        while f.tell() < Path(path).stat().st_size:
            length = u32() ^ key
            key = advance(key)
            if length > 65535:
                raise ValueError('Invalid RGSSAD name length')
            raw = f.read(length)
            if len(raw) != length:
                raise ValueError('Truncated RGSSAD name')
            name = bytearray()
            for c in raw:
                name.append(c ^ (key & 255))
                key = advance(key)
            try:
                name = name.decode('utf-8')
            except UnicodeDecodeError:
                name = name.decode('cp932')
            name = safe_name(name)
            size = u32() ^ key
            key = advance(key)
            if f.tell() + size > Path(path).stat().st_size:
                raise ValueError('Truncated RGSSAD body')
            if wanted is not None and name not in wanted:
                f.seek(size, 1)
                continue
            body = bytearray(f.read(size))
            body_key = key
            for i in range(0, size, 4):
                for j in range(min(4, size-i)):
                    body[i+j] ^= (body_key >> (8*j)) & 255
                body_key = advance(body_key)
            yield name, bytes(body)


class MarshalReader:
    """Scripts 전용 부분집합. 일반 게임 객체는 역직렬화하지 않는다."""
    def __init__(self, data):
        self.data, self.pos, self.objects, self.symbols = data, 0, [], []

    def take(self, n):
        if n < 0 or self.pos + n > len(self.data):
            raise ValueError('Truncated Marshal')
        b = self.data[self.pos:self.pos+n]
        self.pos += n
        return b

    def integer(self):
        c = int.from_bytes(self.take(1), 'little', signed=True)
        if c == 0:
            return 0
        if c > 4:
            return c - 5
        if c < -4:
            return c + 5
        raw = int.from_bytes(self.take(abs(c)), 'little')
        return raw if c > 0 else raw - (1 << (8 * abs(c)))

    def read(self):
        tag = self.take(1)
        if tag == b'i':
            return self.integer()
        if tag in (b'0', b'T', b'F'):
            return {b'0': None, b'T': True, b'F': False}[tag]
        if tag == b'@':
            return self.objects[self.integer()]
        if tag == b';':
            return self.symbols[self.integer()]
        if tag == b':':
            value = self.take(self.integer())
            self.symbols.append(value)
            return value
        if tag == b'I':
            value = self.read()
            for _ in range(self.integer()):
                self.read()
                self.read()
            return value
        if tag == b'"':
            value = self.take(self.integer())
            self.objects.append(value)
            return value
        if tag == b'[':
            value = []
            self.objects.append(value)
            for _ in range(self.integer()):
                value.append(self.read())
            return value
        raise ValueError('Unsupported Marshal tag: ' + repr(tag))


def marshal_load(data):
    reader = MarshalReader(data)
    if reader.take(2) != b'\x04\x08':
        raise ValueError('Expected Marshal 4.8')
    value = reader.read()
    if reader.pos != len(data):
        raise ValueError('Trailing Marshal bytes')
    return value


def marshal_dump(value):
    def integer(n):
        if n == 0:
            return b'\0'
        if 0 < n < 123:
            return bytes([n + 5])
        if -124 < n < 0:
            return bytes([(n - 5) & 255])
        for width in range(1, 5):
            if (n >= 0 and n < 1 << (width*8)) or (n < 0 and n >= -(1 << (width*8))):
                return bytes([width if n >= 0 else 256-width]) + (n & ((1 << (width*8))-1)).to_bytes(width, 'little')
        raise ValueError('Marshal integer out of range')
    def encode(v):
        if isinstance(v, int):
            return b'i' + integer(v)
        if isinstance(v, bytes):
            return b'"' + integer(len(v)) + v
        if isinstance(v, list):
            return b'[' + integer(len(v)) + b''.join(encode(x) for x in v)
        raise ValueError('Unsupported Marshal value')
    return b'\x04\x08' + encode(value)



REPLACEMENTS = {146: ('EasyConv', 'easy_conv.rb'), 147: ('Ini_File', 'ini_file.rb'),
                150: ('Hn_Rg_Bitmap', 'bitmap.rb'), 169: ('HnDebugWindow', 'debug_window.rb')}


def patched_scripts(data):
    scripts = marshal_load(data)
    if len(scripts) != 174 or scripts[172][1] != b'Main':
        raise ValueError('Unexpected script layout; expected Ver1.072 Korean patch')
    for index, (name, patch) in REPLACEMENTS.items():
        if scripts[index][1] != name.encode('utf-8'):
            raise ValueError('Unexpected script at index ' + str(index))
        source = (ROOT / 'patches' / patch).read_text(encoding='utf-8-sig').encode('utf-8')
        scripts[index] = [scripts[index][0], ('Web_' + name).encode(), zlib.compress(source)]
    source = (ROOT / 'patches/font.rb').read_text(encoding='utf-8-sig').encode('utf-8')
    scripts.insert(172, [0x575001, b'Web_Font', zlib.compress(source)])
    return marshal_dump(scripts)


def web_ini(data):
    # CP949 제목을 추측 변환하지 않고 저장 경로 식별자도 겸하는 ASCII 제목으로 고정한다.
    text = data.decode('cp949')
    lines = []
    seen = set()
    for line in text.splitlines():
        if '=' in line:
            key = line.split('=', 1)[0].strip().lower()
            if key == 'scripts':
                line = 'Scripts=Data/ScriptsWeb.rvdata'
                seen.add(key)
            elif key == 'title':
                line = 'Title=DBZRPG-KO-Web-v1'
                seen.add(key)
        lines.append(line)
    if seen != {'scripts', 'title'}:
        raise ValueError('Expected Scripts and Title in Game.ini')
    return ('\n'.join(lines) + '\n').encode('utf-8')


def sha256(path):
    with Path(path).open('rb') as file:
        return hashlib.file_digest(file, 'sha256').hexdigest()


def validate_output(game, kopatch, output):
    game, kopatch, output = Path(game).resolve(), Path(kopatch).resolve(), Path(output).resolve()
    local = (ROOT / 'local').resolve()
    if not output.is_relative_to(local):
        raise ValueError('Game output must be under local/')
    if output.is_relative_to(game) or output.is_relative_to(kopatch):
        raise ValueError('Output must not overwrite input')
    reserved = { (ROOT / 'local/runner' / name).resolve()
                 for name in ('dbzrpg-ko.mkxpz', 'orig-jp.mkxpz') }
    if output in reserved:
        raise ValueError('Output must not overwrite baseline bundles')


def font_substitutions():
    # 별칭은 한 번만 치환되므로 FreeType의 실제 family로 바로 연결한다.
    aliases = ['UmePlus Gothic', 'Ume Gothic', 'Arial', '\uff2d\uff33 \u30b4\u30b7\u30c3\u30af',
               'MS Gothic', 'VL Gothic', 'Verdana', 'PixelMplus12', '\u7f8e\u54b2\u30b4\u30b7\u30c3\u30af',
               'Galmuri11 Regular', 'Galmuri11', 'Noto Sans KR Regular']
    return [name + '>Noto Sans KR' for name in aliases]


def encoding_preload():
    return ['Web/encoding.rb', 'Web/legacy_numeric.rb', 'Web/text_shadow.rb', 'Web/data_cache.rb', 'Web/performance.rb', 'Web/screen_layout.rb', 'Web/image_text.rb', 'Web/message_spacing.rb','Web/kanji_text.rb','Web/text_refinements.rb'], {
        'Web/encoding.rb': ROOT / 'patches/encoding.rb',
        'Web/legacy_numeric.rb': ROOT / 'patches/legacy_numeric.rb',
        'Web/text_shadow.rb': ROOT / 'patches/text_shadow.rb',
        'Web/data_cache.rb': ROOT / 'patches/data_cache.rb',
        'Web/performance.rb': ROOT / 'patches/performance.rb',
        'Web/screen_layout.rb': ROOT / 'patches/screen_layout.rb',
        'Web/image_text.rb': ROOT / 'patches/image_text.rb',
        'Web/message_spacing.rb': ROOT / 'patches/message_spacing.rb',
        'Web/kanji_text.rb': ROOT / 'patches/kanji_text.rb',
        'Web/text_refinements.rb': ROOT / 'patches/text_refinements.rb'}


def text_shadow_patch(enabled=False):
    source = (ROOT / 'patches/text_shadow.rb').read_text(encoding='utf-8-sig')
    if source.count('ENABLED = false') != 1:
        raise ValueError('Unexpected text shadow template')
    if enabled:
        source = source.replace('ENABLED = false', 'ENABLED = true')
    return source.encode('utf-8')


def build_bundle(game, kopatch, output, text_shadow=False):
    game, kopatch, output = Path(game).resolve(), Path(kopatch).resolve(), Path(output).resolve()
    validate_output(game, kopatch, output)
    protected = [kopatch / 'Game.rgss2a', kopatch / 'Game.ini',
                 game / 'Game.rgss2a', game / 'Game.ini']
    baseline = ROOT / 'local/runner/dbzrpg-ko.mkxpz'
    if baseline.exists():
        protected.append(baseline)
    before = {str(p.relative_to(ROOT)): sha256(p) for p in protected}
    scripts = dict(read_rgssad(kopatch / 'Game.rgss2a', {'Data/Scripts.rvdata'}))['Data/Scripts.rvdata']
    patched = patched_scripts(scripts)
    records = {}
    folded = {}
    def add(name, source):
        name = safe_name(name)
        if name.lower() in folded:
            raise ValueError('Duplicate/case collision: ' + name)
        folded[name.lower()] = name
        records[name] = source
    # 실행 파일·DLL·기존 세이브·문서는 게임 묶음에서 제외한다.
    for directory in ('Audio', 'Graphics', 'Fonts', 'Data'):
        for path in sorted((game / directory).rglob('*')):
            if path.is_file():
                if path.is_symlink():
                    raise ValueError('Symlink input: ' + str(path))
                name = path.relative_to(game).as_posix()
                if path.suffix.lower() in ('.exe', '.dll', '.ini', '.rb') or name.lower() == 'data/scriptsweb.rvdata':
                    continue
                add(name, path)
    add('Game.rgss2a', kopatch / 'Game.rgss2a')
    add('Game.ini', web_ini((kopatch / 'Game.ini').read_bytes()))
    add('Data/ScriptsWeb.rvdata', patched)
    add('Fonts/NotoSansKR-Regular.ttf', ROOT / 'app/public/fonts/NotoSansKR-Regular.ttf')
    add('Fonts/OFL-NotoSansKR.txt', ROOT / 'app/public/licenses/OFL-NotoSansKR.txt')
    preload_names, preload_files = encoding_preload()
    for name, source in preload_files.items():
        add(name, text_shadow_patch(text_shadow) if name == 'Web/text_shadow.rb'
            else source.read_text(encoding='utf-8-sig').encode('utf-8'))
    config = {'preloadScript': preload_names, 'rgssVersion': 2, 'syntaxTransform': 2, 'defScreenW': 640, 'defScreenH': 480,
              'windowTitle': 'DBZRPG-KO-Web-v1', 'fontKerning': False,
              'enableHires': True, 'textureScalingFactor': 2.0,
              'framebufferScalingFactor': 2.0, 'atlasScalingFactor': 2.0,
              'webDisplayProfile': 'noto-h2-v3', 'webTextQuality': 'high', 'webTextShadow': bool(text_shadow),
              'fontSub': font_substitutions()}
    add('mkxp.json', json.dumps(config, ensure_ascii=False, indent=2).encode('utf-8'))
    output.parent.mkdir(parents=True, exist_ok=True)
    temp = output.with_suffix('.building.mkxpz')
    if temp.exists():
        raise FileExistsError('Previous build remains: ' + str(temp))
    with zipfile.ZipFile(temp, 'w', compression=zipfile.ZIP_STORED, allowZip64=True) as archive:
        for name, source in sorted(records.items()):
            info = zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_STORED
            info.external_attr = 0o100644 << 16
            info.file_size = len(source) if isinstance(source, bytes) else source.stat().st_size
            with archive.open(info, 'w') as target:
                if isinstance(source, bytes):
                    target.write(source)
                else:
                    with source.open('rb') as file:
                        while chunk := file.read(1024 * 1024):
                            target.write(chunk)
    with zipfile.ZipFile(temp) as archive:
        bad = archive.testzip()
        if bad:
            raise ValueError('ZIP CRC failure: ' + bad)
        assert all(x.compress_type == zipfile.ZIP_STORED for x in archive.infolist())
        assert archive.read('Data/ScriptsWeb.rvdata') == patched
        result_scripts = marshal_load(archive.read('Data/ScriptsWeb.rvdata'))
        original_scripts = marshal_load(scripts)
        # 교체하지 않은 스크립트는 압축 본문까지 원래 바이트 그대로 보존한다.
        for index, entry in enumerate(original_scripts):
            if index not in REPLACEMENTS:
                assert entry == result_scripts[index + (index >= 172)]
    after = {str(p.relative_to(ROOT)): sha256(p) for p in protected}
    if before != after:
        raise ValueError('Input changed during build')
    temp.replace(output)
    result = {'output': str(output.relative_to(ROOT)), 'bytes': output.stat().st_size,
              'sha256': sha256(output), 'zip_entries': len(records), 'zip_crc': 'passed',
              'compression': 'ZIP_STORED', 'input_unchanged': before == after,
              'protected_sha256': before, 'scripts_before': 174, 'scripts_after': 175,
              'replaced': {str(i): p for i, (_, p) in REPLACEMENTS.items()},
              'inserted': 'Web_Font before Main', 'unchanged_scripts': 170,
              'config': config}
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--game', type=Path, default=ROOT / 'local/game/DragonBallZ_RPG_Ver1.072')
    parser.add_argument('--kopatch', type=Path, default=ROOT / 'local/kopatch')
    parser.add_argument('--output', type=Path, default=ROOT / 'local/runner/aeth/aetherion.mkxpz')
    parser.add_argument('--text-shadow', action='store_true', help='글자 그림자 켜기 (기본값: 끔)')
    args = parser.parse_args()
    result = build_bundle(args.game, args.kopatch, args.output, args.text_shadow)
    log = ROOT / 'local/logs/phase1-build.json'
    log.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps(result, ensure_ascii=True, indent=2))


if __name__ == '__main__':
    main()
