"""게임 자료 없는 합성 ZIP으로 로컬 계측 묶음의 보존·경로 보호를 검사한다."""
import base64
from contextlib import redirect_stdout
import io
import importlib.util
import json
from pathlib import Path
import shutil
import unittest
import uuid
import zipfile
import zlib

from phase1_build import marshal_dump, marshal_load

_SPEC = importlib.util.spec_from_file_location('loading_fixture', Path(__file__).with_name('make-loading-fixture.py'))
build = importlib.util.module_from_spec(_SPEC)
_SPEC.loader.exec_module(build)


class LoadingFixtureTests(unittest.TestCase):
    def setUp(self):
        local = (build.ROOT / 'local').resolve()
        local.mkdir(exist_ok=True)
        # Windows 제한 실행에서 mkdtemp의 0700 ACL이 후속 파일 접근을 막아 상속 ACL을 쓴다.
        self.work = (local / ('loading-fixture-test-' + uuid.uuid4().hex)).resolve()
        self.assertTrue(self.work.is_relative_to(local))
        self.work.mkdir()
        self.addCleanup(shutil.rmtree, self.work)
        self.scripts = [[10, b'Intro', zlib.compress(b'# synthetic intro\n')],
                        [20, b'Main', zlib.compress(b'# synthetic main\n')],
                        [30, b'After', zlib.compress(b'# synthetic after\n')]]
        self.payloads = {'Game.ini': b'[Game]\nScripts=Data/ScriptsWeb.rvdata\n',
                         'Data/ScriptsWeb.rvdata': marshal_dump(self.scripts),
                         'Graphics/\uac00\ub098.png': bytes(range(256)),
                         'Audio/test.ogg': b'synthetic audio bytes'}
        self.save_payloads = {'saves/mkxp-z/Saves/Synthetic/Save1.rvdata': b'synthetic save bytes',
                              'saves/mkxp-z/Saves/Synthetic/WebSettings.ini': b'synthetic=true\n'}
        self.source, self.saves = self.make_inputs(self.work)

    def make_inputs(self, directory, source_name='original.mkxpz', saves_name='original-saves.zip'):
        directory.mkdir(parents=True, exist_ok=True)
        source, saves = directory / source_name, directory / saves_name
        with zipfile.ZipFile(source, 'w', compression=zipfile.ZIP_STORED) as archive:
            archive.comment = b'synthetic archive comment'
            for name, data in self.payloads.items():
                info = zipfile.ZipInfo(name, (2026, 1, 2, 3, 4, 6))
                info.comment = b'synthetic entry comment'
                archive.writestr(info, data)
        with zipfile.ZipFile(saves, 'w') as archive:
            for name, data in self.save_payloads.items():
                archive.writestr(name, data)
        return source, saves

    def generate(self, source=None, output=None, saves=None):
        with redirect_stdout(io.StringIO()):
            return build.make_fixture(source or self.source,
                                      output or self.work / 'generated/fixture.mkxpz',
                                      saves or self.saves)

    def test_preserves_sources_entries_and_existing_scripts(self):
        before_source, before_saves = self.source.read_bytes(), self.saves.read_bytes()
        result = self.generate()
        self.assertEqual(self.source.read_bytes(), before_source)
        self.assertEqual(self.saves.read_bytes(), before_saves)
        with zipfile.ZipFile(self.source) as source, zipfile.ZipFile(result['fixture']) as fixture:
            self.assertEqual(source.namelist(), fixture.namelist())
            self.assertEqual(source.comment, fixture.comment)
            for name, data in self.payloads.items():
                self.assertEqual(source.getinfo(name).date_time, fixture.getinfo(name).date_time)
                self.assertEqual(source.getinfo(name).comment, fixture.getinfo(name).comment)
                if name != 'Data/ScriptsWeb.rvdata':
                    self.assertEqual(fixture.read(name), data)
            scripts = marshal_load(fixture.read('Data/ScriptsWeb.rvdata'))
        probes = [i for i, script in enumerate(scripts) if script[1] == b'Web_LoadingProbe']
        self.assertEqual(len(probes), 1)
        self.assertEqual(scripts[probes[0] + 1][1], b'Main')
        self.assertEqual(zlib.decompress(scripts[probes[0]][2]),
                         (build.ROOT / 'tools/loading-probe.rb').read_bytes())
        del scripts[probes[0]]
        self.assertEqual(scripts, self.scripts)
        self.assertTrue(result['sourceUnchanged'])
        self.assertTrue(result['existingScriptsUnchanged'])
        self.assertTrue(result['crcVerified'])

    def test_entry_offsets_and_saved_bytes_match(self):
        result = self.generate()
        index = json.loads(Path(result['entries']).read_text(encoding='utf-8'))
        raw = Path(result['fixture']).read_bytes()
        self.assertEqual(index['fixtureBytes'], len(raw))
        self.assertEqual(index['changedEntries'], ['Data/ScriptsWeb.rvdata'])
        with zipfile.ZipFile(result['fixture']) as fixture:
            self.assertEqual(len(index['entries']), len(self.payloads))
            for entry in index['entries']:
                with self.subTest(path=entry['path']):
                    self.assertEqual(entry['method'], zipfile.ZIP_STORED)
                    self.assertEqual(raw[entry['offset']:entry['end']], fixture.read(entry['path']))
                    self.assertEqual(entry['end'] - entry['offset'], entry['compressedSize'])
                    self.assertEqual(entry['size'], fixture.getinfo(entry['path']).file_size)
                    self.assertEqual(entry['crc32'], '%08x' % fixture.getinfo(entry['path']).CRC)
        saves = json.loads(Path(result['saves']).read_text(encoding='utf-8'))
        self.assertEqual({name: base64.b64decode(data, validate=True) for name, data in saves.items()},
                         self.save_payloads)

    def test_rejects_output_outside_local_before_writing(self):
        output = build.ROOT / ('loading-fixture-forbidden-' + self.work.name + '.mkxpz')
        self.assertFalse(output.exists())
        with self.assertRaisesRegex(ValueError, 'under this workspace local'):
            self.generate(output=output)
        self.assertFalse(output.exists())

    def test_rejects_output_equal_to_source_before_writing(self):
        before = self.source.read_bytes()
        with self.assertRaisesRegex(ValueError, 'overwrite input'):
            self.generate(output=self.source)
        self.assertEqual(self.source.read_bytes(), before)

    def test_rejects_input_that_already_contains_probe(self):
        result = self.generate()
        source = Path(result['fixture'])
        before = source.read_bytes()
        with self.assertRaisesRegex(ValueError, 'already instrumented'):
            self.generate(source=source, output=self.work / 'second/fixture.mkxpz')
        self.assertEqual(source.read_bytes(), before)

    def test_rejects_sidecar_paths_that_equal_inputs(self):
        # 이 보호가 빠지면 성공 보고 뒤 원본 ZIP이 JSON으로 바뀔 수 있다.
        cases = [('entries.json', 'original-saves.zip'),
                 ('saves.json', 'original-saves.zip'),
                 ('original.mkxpz', 'entries.json'),
                 ('original.mkxpz', 'saves.json')]
        for i, (source_name, saves_name) in enumerate(cases):
            with self.subTest(source=source_name, saves=saves_name):
                directory = self.work / ('collision-' + str(i))
                source, saves = self.make_inputs(directory, source_name, saves_name)
                before_source, before_saves = source.read_bytes(), saves.read_bytes()
                with self.assertRaises(ValueError):
                    self.generate(source, directory / 'fixture.mkxpz', saves)
                self.assertEqual(source.read_bytes(), before_source)
                self.assertEqual(saves.read_bytes(), before_saves)

    def test_rejects_other_artifact_input_collisions(self):
        cases = [('original.mkxpz', 'fixture.mkxpz'),
                 ('fixture.building.mkxpz', 'original-saves.zip'),
                 ('original.mkxpz', 'fixture.building.mkxpz')]
        for i, (source_name, saves_name) in enumerate(cases):
            with self.subTest(source=source_name, saves=saves_name):
                directory = self.work / ('other-collision-' + str(i))
                source, saves = self.make_inputs(directory, source_name, saves_name)
                before_source, before_saves = source.read_bytes(), saves.read_bytes()
                with self.assertRaises(ValueError):
                    self.generate(source, directory / 'fixture.mkxpz', saves)
                self.assertEqual(source.read_bytes(), before_source)
                self.assertEqual(saves.read_bytes(), before_saves)

    def test_rejects_overlapping_output_artifacts(self):
        for name in ['entries.json', 'saves.json']:
            with self.subTest(name=name), self.assertRaises(ValueError):
                self.generate(output=self.work / name)

    def test_rejects_existing_hardlink_sidecar_to_input(self):
        directory = self.work / 'hardlink'
        directory.mkdir()
        linked = directory / 'entries.json'
        try:
            linked.hardlink_to(self.source)
        except OSError as error:
            self.skipTest('Hard links unavailable: ' + str(error))
        before = self.source.read_bytes()
        with self.assertRaisesRegex(ValueError, 'overwrite input'):
            self.generate(output=directory / 'fixture.mkxpz')
        self.assertEqual(self.source.read_bytes(), before)


if __name__ == '__main__':
    unittest.main()
