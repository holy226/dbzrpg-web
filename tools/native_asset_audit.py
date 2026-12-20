"""합본 ZIP의 스크립트와 데이터가 부르는 그림·소리가 실제로 들어 있는지 전수 검사한다.
사용: python tools/native_asset_audit.py  → local/native/asset-audit.txt"""
import re
import struct
import sys
import zipfile
import zlib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_native_zip as native  # noqa: E402

ROOT = native.ROOT
IMAGE, SOUND = ('.png', '.jpg', '.jpeg', '.bmp'), ('.ogg', '.mp3', '.wav', '.mid', '.midi', '.wma')


class Marshal:
    """필요한 만큼만 읽는 Ruby Marshal 해석기. 객체는 ('클래스', {변수: 값})로 만든다."""

    def __init__(self, data):
        self.d, self.p, self.sym, self.obj = data, 2, [], []

    def byte(self):
        self.p += 1
        return self.d[self.p - 1]

    def num(self):
        c = struct.unpack('b', bytes([self.byte()]))[0]
        if c == 0:
            return 0
        if 4 < c:
            return c - 5
        if c < -4:
            return c + 5
        raw = self.take(abs(c))
        return int.from_bytes(raw, 'little') - (1 << 8 * -c if c < 0 else 0)

    def take(self, n):
        self.p += n
        return self.d[self.p - n:self.p]

    def keep(self, value):
        self.obj.append(value)
        return value

    def load(self):
        t = chr(self.byte())
        if t in '0TF':
            return {'0': None, 'T': True, 'F': False}[t]
        if t == 'i':
            return self.num()
        if t == ':':
            self.sym.append(self.take(self.num()).decode())
            return self.sym[-1]
        if t == ';':
            return self.sym[self.num()]
        if t == '@':
            return self.obj[self.num()]
        if t == 'I':
            value = self.load()
            for _ in range(self.num()):
                self.load(), self.load()
            return value
        if t in '"f':
            return self.keep(self.take(self.num()))
        if t == '[':
            out = self.keep([])
            out.extend(self.load() for _ in range(self.num()))
            return out
        if t in '{}':
            out = self.keep({})
            for _ in range(self.num()):
                key = self.load()
                out[str(key)] = self.load()
            if t == '}':
                self.load()
            return out
        if t == 'o':
            fields = {}
            out = self.keep((self.load(), fields))
            for _ in range(self.num()):
                key = self.load()
                fields[key] = self.load()
            return out
        if t == 'u':
            self.load()
            return self.keep(self.take(self.num()))
        raise ValueError('모르는 형식 %r @%d' % (t, self.p))


FOLDERS = {'RPG::BGM': ['Audio/BGM'], 'RPG::BGS': ['Audio/BGS'], 'RPG::ME': ['Audio/ME'], 'RPG::SE': ['Audio/SE']}
FIELDS = {'@character_name': 'Graphics/Characters', '@face_name': 'Graphics/Faces', '@parallax_name': 'Graphics/Parallaxes',
          '@battler_name': 'Graphics/Battlers', '@animation1_name': 'Graphics/Animations', '@animation2_name': 'Graphics/Animations'}
CACHE = {'picture': 'Pictures', 'op2_picture': 'Pictures/z2op', 'system': 'System', 'character': 'Characters', 'face': 'Faces',
         'battler': 'Battlers', 'animation': 'Animations', 'parallax': 'Parallaxes'}


def walk(value, want):
    stack = [value]
    while stack:
        item = stack.pop()
        if isinstance(item, tuple):
            name, fields = item
            if name in FOLDERS and fields.get('@name'):
                want(FOLDERS[name][0] + '/' + fields['@name'].decode('utf-8'))
            for key, folder in FIELDS.items():
                if isinstance(fields.get(key), bytes) and fields[key]:
                    want(folder + '/' + fields[key].decode('utf-8'))
            if name == 'RPG::EventCommand' and fields.get('@code') == 231:
                want('Graphics/Pictures/' + fields['@parameters'][1].decode('utf-8'))
            stack.extend(fields.values())
        elif isinstance(item, list):
            stack.extend(item)
        elif isinstance(item, dict):
            stack.extend(item.values())


def main():
    with zipfile.ZipFile(ROOT / 'local/native/DBZ-RPG-KR.zip') as source:
        files = [n.split('/', 1)[1] for n in source.namelist()]
        archive = native.read_archive(source.read(next(n for n in source.namelist() if n.endswith('/Game.rgss2a'))))
    names = set(files) | set(archive)
    stems = {}
    for name in names:
        low = name.lower()
        if low.endswith(IMAGE + SOUND):
            stems.setdefault(low.rsplit('.', 1)[0], name.rsplit('.', 1)[0])
    everything = '\n'.join(stems)
    exact, wants = set(stems.values()), {}

    def want(name, where):
        base = re.sub(r'\.(png|jpe?g|bmp|ogg|mp3|wav|midi?|wma)$', '', name, flags=re.I)
        wants.setdefault(base, where)

    bad, data_count = [], 0
    for name, body in sorted(archive.items()):
        if not name.startswith('Data/') or not name.endswith('.rvdata') or name == 'Data/Scripts.rvdata':
            continue
        try:
            walk(Marshal(body).load(), lambda n, w=name: want(n, w))
            data_count += 1
        except Exception as error:  # noqa: BLE001
            bad.append('%s: %s' % (name, error))

    prefixes, middles = {}, {}
    for index, (_, title, packed) in enumerate(native.marshal_load(archive['Data/Scripts.rvdata'])):
        text = re.sub(r'(?ms)^=begin.*?^=end[^\n]*', '', zlib.decompress(packed).decode('utf-8'))
        if index < 3:
            continue
        for number, line in enumerate(text.split('\n'), 1):
            if line.lstrip().startswith('#'):
                continue
            where = '%d:%s:%d' % (index, title.decode('utf-8', 'replace'), number)
            for found in re.finditer(r'Cache\.(\w+)\(\s*"([^"]*)"\s*(\+)?', line):
                folder = 'Graphics/' + CACHE.get(found[1], '?') + '/'
                (prefixes.setdefault(folder + found[2], where) if found[3] or '#{' in found[2] else want(folder + found[2], where))
            for found in re.finditer(r'"((?:Audio|Graphics)/[^"]*)"\s*(\+)?', line):
                (prefixes.setdefault(found[1].split('#{')[0], where) if found[2] or '#{' in found[1] or found[1].endswith('/') else want(found[1], where))
            for found in re.finditer(r'Cache\.picture\(\s*[$@\w]+\s*\+\s*"([^"]+)"', line):
                middles.setdefault(found[1], where)

    missing = [(n, w) for n, w in wants.items() if n.lower() not in stems]
    case = [(n, w) for n, w in wants.items() if n.lower() in stems and n not in exact]
    low_prefix = [(n, w) for n, w in prefixes.items() if '\n' + n.lower() not in '\n' + everything]
    low_middle = [(n, w) for n, w in middles.items() if n.lower() not in everything]
    out = ['직접 이름 %d개, 앞부분 %d개, 가운데 %d개, 데이터 %d개 검사' % (len(wants), len(prefixes), len(middles), data_count),
           '빠짐 %d / 앞부분 불일치 %d / 가운데 불일치 %d / 대소문자만 다름 %d / 못 읽은 데이터 %d'
           % (len(missing), len(low_prefix), len(low_middle), len(case), len(bad))]
    for label, rows in (('빠짐', missing), ('앞부분', low_prefix), ('가운데', low_middle), ('대소문자', case)):
        out += ['[%s] %s  ← %s' % (label, n, w) for n, w in rows]
    out += ['[데이터] ' + b for b in bad]
    (ROOT / 'local/native/asset-audit.txt').write_text('\n'.join(out), encoding='utf-8')
    print('\n'.join(out[:60]))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
