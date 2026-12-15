"""레인 2 측정 전용 서버. 게임 자료는 local/의 지정 fixture 하나만 제공한다."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import argparse
import hashlib
from pathlib import Path
from urllib.parse import unquote, urlsplit

WORKSPACE = Path(__file__).resolve().parents[1]
ROOT = (WORKSPACE / "app/dist").resolve()
FIXTURE = WORKSPACE / "local/feedback/lane-loading/fixture.mkxpz"
FIXTURE_SHA256 = ""
FIXTURE_STAT = None


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        self.send_header("Cross-Origin-Embedder-Policy", "require-corp")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Loading-Harness", "1")
        super().end_headers()

    def list_directory(self, path):
        self.send_error(403, "디렉터리 목록은 제공하지 않습니다.")

    def send_head(self):
        request_path = unquote(urlsplit(self.path).path)
        if request_path == "/dbzrpg/__fixture":
            local_root = (WORKSPACE / "local").resolve()
            fixture = FIXTURE.resolve()
            if not fixture.is_relative_to(local_root) or not fixture.is_file():
                self.send_error(404)
                return None
            metadata = fixture.stat()
            if FIXTURE_STAT != (metadata.st_size, metadata.st_mtime_ns):
                self.send_error(409, "fixture가 바뀌었으므로 측정 서버를 다시 시작하세요.")
                return None
            try:
                stream = fixture.open("rb")
            except OSError:
                self.send_error(404)
                return None
            self.send_response(200)
            self.send_header("Content-Type", "application/octet-stream")
            self.send_header("Content-Length", str(fixture.stat().st_size))
            self.send_header("X-Loading-Fixture-SHA256", FIXTURE_SHA256)
            self.end_headers()
            return stream
        if not request_path.startswith("/dbzrpg/"):
            self.send_error(404)
            return None
        suffix = request_path[len("/dbzrpg/"):]
        if "\\" in suffix or "\0" in suffix or ".." in suffix.split("/"):
            self.send_error(404)
            return None
        target = (ROOT / suffix).resolve()
        if not target.is_relative_to(ROOT):
            self.send_error(404)
            return None
        # 기본 핸들러의 MIME·HEAD·스트림 전송을 그대로 사용한다.
        self.path = "/" + urlsplit(self.path).path[len("/dbzrpg/"):]
        return super().send_head()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="8802 전용 로딩 측정 서버")
    parser.add_argument("--fixture", default="local/feedback/lane-loading/fixture.mkxpz")
    arguments = parser.parse_args()
    selected_fixture = (WORKSPACE / arguments.fixture).resolve()
    if not selected_fixture.is_relative_to((WORKSPACE / "local").resolve()) or selected_fixture.suffix != ".mkxpz" or not selected_fixture.is_file():
        parser.error("fixture는 이 작업 폴더 local/ 아래의 기존 .mkxpz 파일이어야 합니다.")
    FIXTURE = selected_fixture
    metadata = FIXTURE.stat()
    digest = hashlib.sha256()
    with FIXTURE.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    after_hash = FIXTURE.stat()
    if (metadata.st_size, metadata.st_mtime_ns) != (after_hash.st_size, after_hash.st_mtime_ns):
        parser.error("SHA256 계산 중 fixture가 변경되었습니다. 다시 실행하세요.")
    FIXTURE_STAT = (metadata.st_size, metadata.st_mtime_ns)
    FIXTURE_SHA256 = digest.hexdigest()
    print("측정 전용: http://127.0.0.1:8802/dbzrpg/", flush=True)
    ThreadingHTTPServer(("127.0.0.1", 8802), Handler).serve_forever()
