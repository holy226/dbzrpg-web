"""생성 묶음을 게임 실행 없이 검증하고 증거 로그를 남긴다."""
import json
from pathlib import Path
import subprocess
import sys
import zipfile
import zlib
import unittest
import phase1_build as b


def main():
    tests = subprocess.run([sys.executable, '-m', 'unittest', 'discover', '-s', 'tools', '-p', 'test_*.py', '-v'],
                           cwd=b.ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace')
    (b.ROOT / 'local/logs/phase1-tests.txt').write_text(tests.stdout + tests.stderr, encoding='utf-8')
    if tests.returncode:
        raise RuntimeError('Tests failed; see local/logs/phase1-tests.txt')
    manifest = json.loads((b.ROOT / 'local/logs/phase1-build.json').read_text(encoding='utf-8'))
    path = b.ROOT / manifest['output']
    assert b.sha256(path) == manifest['sha256']
    for name, expected in manifest['protected_sha256'].items():
        assert b.sha256(b.ROOT / name) == expected, name
    with zipfile.ZipFile(path) as archive:
        assert archive.testzip() is None
        infos = archive.infolist()
        assert len(infos) == manifest['zip_entries']
        assert all(i.compress_type == zipfile.ZIP_STORED for i in infos)
        assert not any(Path(i.filename).suffix.lower() in ('.exe', '.dll') for i in infos)
        assert len({i.filename.lower() for i in infos}) == len(infos)
        ini = archive.read('Game.ini').decode('utf-8')
        assert 'Scripts=Data/ScriptsWeb.rvdata' in ini
        config = json.loads(archive.read('mkxp.json'))
        assert config['syntaxTransform'] == 2 and config['rgssVersion'] == 2
        assert config['fontSub'] == b.font_substitutions()
        preload_names, preload_files = b.encoding_preload()
        assert config['preloadScript'] == preload_names
        for name, source in preload_files.items():
            assert archive.read(name) == source.read_text(encoding='utf-8-sig').encode('utf-8')
        font_target = (b.ROOT / 'vendor/fonts/Galmuri11.ttf').read_bytes()
        assert archive.read('Fonts/Galmuri11.ttf') == font_target
        scripts = b.marshal_load(archive.read('Data/ScriptsWeb.rvdata'))
        assert len(scripts) == 175 and scripts[173][1] == b'Main'
        for i, (_, patch) in b.REPLACEMENTS.items():
            source = zlib.decompress(scripts[i][2])
            assert source == (b.ROOT / 'patches' / patch).read_text(encoding='utf-8-sig').encode('utf-8')
            assert b'Win32API' not in source
        assert zlib.decompress(scripts[172][2]) == (b.ROOT / 'patches/font.rb').read_text(encoding='utf-8-sig').encode('utf-8')
    result = {'tests_exit_code': tests.returncode, 'tests': unittest.defaultTestLoader.discover(str(b.ROOT / 'tools'), pattern='test_*.py').countTestCases(), 'bundle_sha256': manifest['sha256'],
              'bytes': path.stat().st_size, 'zip_crc': 'passed', 'native_executables_in_zip': 0,
              'all_protected_hashes_unchanged': True, 'scripts': 175, 'patch_sources_match': True,
              'scope': 'offline_bundle_checks', 'browser_evidence': 'separate harness logs and screenshots'}
    (b.ROOT / 'local/logs/phase1-verification.json').write_text(json.dumps(result, indent=2), encoding='utf-8')
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    main()
