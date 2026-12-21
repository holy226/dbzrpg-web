"""합본 ZIP을 같은 망(또는 Tailscale)의 아이폰에 건네는 작은 서버. 인터넷에 올리지 않는다.

사용: python tools/serve_native_zip.py [포트]
주소에 든 무작위 표(token)를 아는 기기만 열 수 있다. 웹판 '세이브 내보내기' ZIP을 올리면 세이브를 넣은 합본을 준다.
"""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import io
import json
from pathlib import Path
import re
import secrets
import shutil
import sys
import threading
import zipfile

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / 'local/native/DBZ-RPG-KR.zip'
OLD = ROOT / 'local/native/DBZ-RPG-KR-114.zip'
WEB = ROOT / 'local/native/DBZ-RPG-WEB.zip'
SEND = ROOT / 'local/native/send'
TOP = 'DBZ-RPG-KR/'
SAVE = re.compile(r'(?:Save[\w-]*\.rvdata|WebSettings\.ini)\Z', re.I)
LIMIT = 32 * 1024 * 1024
LOCK = threading.Lock()

PAGE = '''<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>드래곤볼Z RPG 받기</title><style>
body{font:17px/1.6 -apple-system,"Apple SD Gothic Neo",sans-serif;margin:0 auto;max-width:640px;padding:20px 18px 60px;background:#f7f7f5;color:#1d1d1f}
h1{font-size:24px;margin:0 0 4px}h2{font-size:18px;margin:28px 0 6px}a{color:#0b62c4}
.go{display:block;text-align:center;background:#d9480f;color:#fff;text-decoration:none;font-weight:600;padding:15px;border-radius:12px;margin:10px 0}
.box{background:#fff;border:1px solid #ddd;border-radius:12px;padding:14px 16px}input{font-size:16px;max-width:100%%}#s{margin:8px 0 0}
@media(prefers-color-scheme:dark){body{background:#161617;color:#f2f2f2}.box{background:#242426;border-color:#3a3a3c}a{color:#6cb2ff}.go{color:#fff}}
</style><h1>드래곤볼Z RPG 한글판</h1><div>앱용 합본 <b>%(version)s</b> · %(size)dMB</div>
<h2>1. 세이브 가져오기 (새로 시작할 거면 건너뛰기)</h2><div class="box">웹판에서 일시정지 → <b>세이브 내보내기</b>로 받은 ZIP을 여기서 고르세요.<br>
<input type="file" id="f" accept=".zip,application/zip"><p id="s">%(saves)s</p></div>
<h2>2. 게임 받기</h2><a class="go" href="DBZ-RPG-KR.zip">게임 ZIP 받기</a>
<div>받은 ZIP은 풀지 말고 그대로 두세요. 파일 앱의 ‘다운로드’에 들어갑니다.</div>
<h2>3. 앱 설치 (이미 게임이 돌아가는 앱이 있으면 건너뛰기)</h2><div class="box"><a href="https://apps.apple.com/kr/app/id6804504844">XP Pocket</a> (무료, 광고 있음) 먼저 써 보고,
문제가 있으면 <a href="https://apps.apple.com/kr/app/id6779939767">Runa</a> (4,400원)로 바꾸면 됩니다. 같은 ZIP을 씁니다.</div>
<h2>4. 앱에서 가져오기</h2><div>앱의 가져오기(Import)에서 <b>DBZ-RPG-KR.zip</b>을 고르면 끝입니다.<br>
첫 화면 왼쪽 위에 <b>%(version)s</b>이 보이면 새 판입니다.</div>
%(web)s
%(old)s
<script>f.onchange=async()=>{if(!f.files[0])return;s.textContent='넣는 중…';try{const r=await fetch('saves',{method:'POST',body:f.files[0]});s.textContent=await r.text()}catch(e){s.textContent='실패: '+e}}</script></html>'''


def read_saves(data):
    """웹판 백업 ZIP에서 세이브만 꺼낸다. 같은 이름이면 나중에 쓴 것을 고른다."""
    found, total = {}, 0
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        for info in archive.infolist():
            name = info.filename.rsplit('/', 1)[-1]
            if info.is_dir() or not SAVE.match(name):
                continue
            total += info.file_size
            if total > LIMIT:
                raise ValueError('세이브가 너무 큽니다.')
            if name not in found or info.date_time >= found[name][0]:
                found[name] = (info.date_time, archive.read(info))
    if not any(name.lower().endswith('.rvdata') for name in found):
        raise ValueError('세이브가 들어 있지 않은 ZIP입니다.')
    return {name: body for name, (_, body) in found.items()}


def add_saves(base, saves, output):
    output.parent.mkdir(parents=True, exist_ok=True)
    work = output.with_suffix('.part')
    shutil.copyfile(base, work)
    with zipfile.ZipFile(work, 'a') as archive:
        existing = set(archive.namelist())
        for name, body in sorted(saves.items()):
            if TOP + name in existing:
                raise ValueError('이미 있는 파일: ' + name)
            archive.writestr(zipfile.ZipInfo(TOP + name, (2026, 1, 1, 0, 0, 0)), body)
    work.replace(output)


def current():
    """세이브를 넣은 합본이 지금 빌드보다 새것이면 그것을, 아니면 기본 합본을 준다."""
    merged = SEND / BASE.name
    return merged if merged.exists() and merged.stat().st_mtime >= BASE.stat().st_mtime else BASE


def saves_text():
    path = current()
    if path == BASE:
        return '아직 넣은 세이브가 없습니다.'
    with zipfile.ZipFile(path) as archive:
        names = [n[len(TOP):] for n in archive.namelist() if SAVE.match(n[len(TOP):])]
    return '넣은 세이브: ' + ', '.join(names)


def build_version():
    try:
        return 'v' + json.loads(BASE.with_suffix('.json').read_text(encoding='utf-8'))['version']
    except (OSError, ValueError, KeyError):
        return ''


def old_text():
    if not OLD.exists():
        return ''
    return ('<h2>새 판이 켜지지 않을 때</h2><div class="box">어제 돌아가던 <b>v1.1.4</b>입니다. 이름이 달라 지금 게임을 덮어쓰지 않습니다.<br>'
            '<a href="%s">v1.1.4 받기</a></div>' % OLD.name)


def web_text():
    if not WEB.exists():
        return ''
    return ('<h2>웹판에 넣을 파일</h2><div class="box">웹판(홈 화면 아이콘)용은 앱용과 다릅니다. 받아서 풀지 말고 웹판의 ‘게임 파일 선택’에서 고르세요.<br>'
            '<a class="go" href="%s">웹판용 ZIP 받기 · %dMB</a></div>' % (WEB.name, WEB.stat().st_size // 1000000))


def byte_range(header, size):
    found = re.match(r'bytes=(\d*)-(\d*)\Z', header or '')
    if not found or not (found[1] or found[2]):
        return None
    start = int(found[1]) if found[1] else max(0, size - int(found[2]))
    stop = min(int(found[2]), size - 1) if found[1] and found[2] else size - 1
    return (start, stop) if start <= stop else (size, size - 1)


class Handler(BaseHTTPRequestHandler):
    token = ''
    protocol_version = 'HTTP/1.1'

    def reply(self, code, body, kind='text/plain; charset=utf-8'):
        body = body.encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(body)

    def do_GET(self):
        path = self.path.split('?')[0]
        if path == '/%s/' % self.token:
            return self.reply(200, PAGE % {'version': build_version(), 'size': current().stat().st_size // 1000000, 'saves': saves_text(), 'old': old_text(), 'web': web_text()}, 'text/html; charset=utf-8')
        files = {'/%s/%s' % (self.token, BASE.name): current(), '/%s/%s' % (self.token, OLD.name): OLD, '/%s/%s' % (self.token, WEB.name): WEB}
        if path not in files or not files[path].exists():
            return self.reply(404, '없는 주소입니다.')
        with open(files[path], 'rb') as source:
            size = source.seek(0, 2)
            part = byte_range(self.headers.get('Range'), size)
            if part and part[0] >= size:
                self.send_response(416)
                self.send_header('Content-Range', 'bytes */%d' % size)
                self.send_header('Content-Length', '0')
                return self.end_headers()
            start, stop = part or (0, size - 1)
            self.send_response(206 if part else 200)
            if part:
                self.send_header('Content-Range', 'bytes %d-%d/%d' % (start, stop, size))
            self.send_header('Accept-Ranges', 'bytes')
            self.send_header('Content-Type', 'application/zip')
            self.send_header('Content-Disposition', 'attachment; filename="%s"' % path.rsplit('/', 1)[-1])
            self.send_header('Content-Length', str(stop - start + 1))
            self.end_headers()
            if self.command == 'HEAD':
                return None
            source.seek(start)
            left = stop - start + 1
            while left:
                chunk = source.read(min(left, 1 << 20))
                self.wfile.write(chunk)
                left -= len(chunk)
            print('보냄 %d-%d / %d' % (start, stop, size), flush=True)
        return None

    do_HEAD = do_GET

    def do_POST(self):
        size = int(self.headers.get('Content-Length') or 0)
        if self.path != '/%s/saves' % self.token or not 0 < size <= LIMIT:
            self.close_connection = True
            return self.reply(404 if 0 < size <= LIMIT else 413, '받을 수 없는 요청입니다.')
        data = self.rfile.read(size)
        try:
            with LOCK:
                add_saves(BASE, read_saves(data), SEND / BASE.name)
            return self.reply(200, saves_text() + ' — 이제 아래에서 게임을 받으세요.')
        except (ValueError, zipfile.BadZipFile) as error:
            return self.reply(400, '넣지 못했습니다: %s' % error)

    def log_message(self, *args):
        pass


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    SEND.mkdir(parents=True, exist_ok=True)
    note = SEND / 'token.txt'
    if not note.exists():
        note.write_text(secrets.token_urlsafe(9).replace('-', 'x').replace('_', 'y'))
    Handler.token = note.read_text().strip()
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8860
    server = ThreadingHTTPServer(('0.0.0.0', port), Handler)
    print('http://<PC 주소>:%d/%s/' % (port, Handler.token), flush=True)
    server.serve_forever()


if __name__ == '__main__':
    main()
