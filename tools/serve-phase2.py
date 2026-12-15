"""phase2 상대 경로 검증용 정적 서버. 배포는 하지 않는다."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit
ROOT=Path(__file__).resolve().parents[1]/'app/dist'
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(ROOT),**kwargs)
 def do_GET(self):
  if not urlsplit(self.path).path.startswith('/dbzrpg/'):
   self.send_error(404);return
  self.path=self.path[len('/dbzrpg'):]
  super().do_GET()
import os
ThreadingHTTPServer(('127.0.0.1',int(os.environ.get('PORT','8794'))),Handler).serve_forever()
