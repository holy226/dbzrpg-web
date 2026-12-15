"""화면 점검용 로컬 서버. 공유 CDP의 별도 context에서 SW 없이 격리 실행한다."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1] / 'app/dist'
class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)
    def end_headers(self):
        self.send_header('Cross-Origin-Opener-Policy', 'same-origin')
        self.send_header('Cross-Origin-Embedder-Policy', 'require-corp')
        super().end_headers()
    def do_GET(self):
        if not self.path.startswith('/dbzrpg/'):
            self.send_error(404)
            return
        self.path = self.path[len('/dbzrpg'):]
        super().do_GET()
ThreadingHTTPServer(('127.0.0.1', 8812), Handler).serve_forever()
