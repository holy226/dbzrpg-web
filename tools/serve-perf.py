"""8814 로컬 성능 시험 전용. 외부 게임 자료를 공개하지 않는다."""
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import importlib.util

spec=importlib.util.spec_from_file_location('serve_loading',Path(__file__).with_name('serve-loading.py'))
serve_loading=importlib.util.module_from_spec(spec)
spec.loader.exec_module(serve_loading)

BASE = Path(__file__).resolve().parents[1] / 'local/feedback/lane-perf'
class Handler(serve_loading.Handler):
    def send_head(self):
        path=urlsplit(self.path).path
        if path.startswith('/dbzrpg/__perf/'):
            name=path.rsplit('/',1)[-1]
            if name not in ['B2.mkxpz','T1.mkxpz','A1.mkxpz','TA1.mkxpz','final.mkxpz']:
                self.send_error(404)
                return None
            target=BASE/name
            if not target.is_file():
                self.send_error(404)
                return None
            self.send_response(200)
            self.send_header('Content-Length',str(target.stat().st_size))
            self.send_header('Content-Type','application/octet-stream')
            self.end_headers()
            return target.open('rb')
        return super().send_head()

if __name__=='__main__':
    ThreadingHTTPServer(('127.0.0.1',8814),Handler).serve_forever()
