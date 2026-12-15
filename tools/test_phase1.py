"""합성 자료로 게임 자료 없이 묶음 형식을 검증한다."""
import struct
import unittest
from pathlib import Path
import phase1_build as build
import zlib

class FormatTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        (build.ROOT / "local/work-phase1").mkdir(parents=True, exist_ok=True)

    def test_marshal_known_bytes(self):
        data = b'\x04\x08[\x06[\x08i\x06"\x06A"\x06B'
        self.assertEqual(build.marshal_load(data), [[1, b'A', b'B']])
        self.assertEqual(build.marshal_dump([[1, b'A', b'B']]), data)

    def test_integer_boundaries(self):
        values = [-2147483648, -124, -123, -1, 0, 1, 122, 123, 255, 256, 2147483647]
        self.assertEqual(build.marshal_load(build.marshal_dump(values)), values)

    def test_rgssad_vector(self):
        key = 0xDEADCAFE
        out = bytearray(b'RGSSAD\x00\x01')
        name = b'Data\\Test'
        out += struct.pack('<I', len(name) ^ key)
        key = (key * 7 + 3) & 0xffffffff
        for c in name:
            out.append(c ^ (key & 255))
            key = (key * 7 + 3) & 0xffffffff
        out += struct.pack('<I', 5 ^ key)
        key = (key * 7 + 3) & 0xffffffff
        out += bytes(a ^ b for a, b in zip(b'hello', struct.pack('<I', key) + struct.pack('<I', (key*7+3)&0xffffffff)))
        path = build.ROOT / 'local/work-phase1/sample.rgss2a'
        path.write_bytes(out)
        self.assertEqual(dict(build.read_rgssad(path)), {'Data/Test': b'hello'})

    def test_unsafe_names(self):
        for path in ['../x', '/x', 'C:/x', 'a/../../x', 'a//x']:
            with self.subTest(path=path), self.assertRaises(ValueError):
                build.safe_name(path)
        self.assertEqual(build.safe_name('Data\\가나다.rvdata'), 'Data/가나다.rvdata')

    def test_output_cannot_replace_baseline_or_sources(self):
        game = build.ROOT / 'local/game/DragonBallZ_RPG_Ver1.072'
        ko = build.ROOT / 'local/kopatch'
        for output in [build.ROOT / 'outside.mkxpz', game / 'test.mkxpz', ko / 'test.mkxpz',
                       build.ROOT / 'local/runner/dbzrpg-ko.mkxpz',
                       build.ROOT / 'local/runner/orig-jp.mkxpz']:
            with self.subTest(output=output), self.assertRaises(ValueError):
                build.validate_output(game, ko, output)
        build.validate_output(game, ko, build.ROOT / 'local/runner/aeth/aetherion.mkxpz')

    def test_unknown_marshal_fails_closed(self):
        with self.assertRaises(ValueError):
            build.marshal_load(b'\x04\x08o')

    def test_marshal_links_and_encoding_wrapper(self):
        data = b'\x04\x08[\x07I"\x06A\x06:\x06ET@\x06'
        self.assertEqual(build.marshal_load(data), [b'A', b'A'])

    def test_marshal_truncated_rejected(self):
        for data in [b'\x04', b'\x04\x08"\x08A', b'\x04\x08i', b'\x04\x080x']:
            with self.subTest(data=data), self.assertRaises(ValueError):
                build.marshal_load(data)

    def test_ini_rewrites_only_generated_bytes(self):
        original = '[Game]\r\nLibrary=RGSS202J.dll\r\nScripts=Data\\Scripts.rvdata\r\nTitle=\ud55c\uae00\r\nProgress=7\r\n'.encode('cp949')
        result = build.web_ini(original).decode('utf-8')
        self.assertIn('Scripts=Data/ScriptsWeb.rvdata', result)
        self.assertIn('Title=DBZRPG-KO-Web-v1', result)
        self.assertIn('Progress=7', result)
        self.assertIn('Title=\ud55c\uae00'.encode('cp949'), original)

    def test_encoding_preload_is_packaged_before_game_scripts(self):
        config, files = build.encoding_preload()
        self.assertEqual(config, ['Web/encoding.rb', 'Web/legacy_numeric.rb', 'Web/text_shadow.rb', 'Web/data_cache.rb', 'Web/performance.rb', 'Web/screen_layout.rb', 'Web/image_text.rb', 'Web/message_spacing.rb','Web/kanji_text.rb','Web/text_refinements.rb'])
        self.assertEqual(files['Web/legacy_numeric.rb'], build.ROOT / 'patches/legacy_numeric.rb')
        self.assertEqual(files['Web/encoding.rb'], build.ROOT / 'patches/encoding.rb')
        self.assertEqual(files['Web/text_shadow.rb'], build.ROOT / 'patches/text_shadow.rb')
        self.assertEqual(list(files), config)
        for path in ['Web/screen_layout.rb', 'Web/image_text.rb', 'Web/message_spacing.rb','Web/kanji_text.rb','Web/text_refinements.rb']:
            self.assertEqual(files[path], build.ROOT / 'patches' / path.split('/')[-1])
            self.assertTrue(files[path].is_file())
        # 브라우저와 Python 빌더가 같은 이전 프로필을 사용해야 한다.
        profile = (build.ROOT / 'app/src/display-profile.ts').read_text(encoding='utf-8')
        self.assertIn("DISPLAY_PROFILE='noto-h2-v3'", profile)
        self.assertIn("'webDisplayProfile': 'noto-h2-v3'", (build.ROOT / 'tools/phase1_build.py').read_text(encoding='utf-8'))
        self.assertIn(b'Encoding::UTF_8', files['Web/encoding.rb'].read_bytes())

    def test_script_layer_preserves_other_entries(self):
        scripts = [[i, b'untouched', zlib.compress(b'# test')] for i in range(174)]
        for i, (name, _) in build.REPLACEMENTS.items():
            scripts[i][1] = name.encode()
        scripts[172][1] = b'Main'
        result = build.marshal_load(build.patched_scripts(build.marshal_dump(scripts)))
        self.assertEqual(len(result), 175)
        self.assertEqual(result[172][1], b'Web_Font')
        for i, entry in enumerate(scripts):
            if i not in build.REPLACEMENTS:
                self.assertEqual(result[i + (i >= 172)], entry)
            else:
                self.assertNotIn(b'Win32API', zlib.decompress(result[i][2]))
        with self.assertRaises(ValueError):
            build.patched_scripts(build.marshal_dump(scripts[:-1]))

if __name__ == '__main__':
    unittest.main()

