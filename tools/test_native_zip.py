"""합본 빌드 도구 시험. 게임 자료 없이 돈다."""
from pathlib import Path
import sys
import tempfile
import unittest
import zlib

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_native_zip as native  # noqa: E402
import phase1_build as old  # noqa: E402


def fake_scripts():
    scripts = [[i, b'Section', zlib.compress(('# %d 한글\n$x = "ド"\n' % i).encode())] for i in range(174)]
    for index, (name, _) in old.REPLACEMENTS.items():
        scripts[index][1] = name.encode('utf-8')
    scripts[3][1:] = [b'Cache', zlib.compress('module Cache\nend\n'.encode())]
    scripts[148][2] = zlib.compress(b'$rx_top_event_before_title = true\n')
    scripts[172][1] = b'Main'
    scripts[173][2] = zlib.compress(b'\r\n')
    return old.marshal_dump(scripts)


class NativeZipTest(unittest.TestCase):
    def test_archive_round_trip_matches_old_reader(self):
        entries = {'Data/a.rvdata': b'', 'Graphics/Pictures/カード.png': bytes(range(256)) * 37 + b'xyz', '한글.txt': b'1'}
        data = native.write_archive(entries)
        self.assertEqual(native.read_archive(data), entries)
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / 'Game.rgss2a'
            path.write_bytes(data)
            self.assertEqual(dict(old.read_rgssad(path)), entries)

    def test_large_entry_grows_keystream(self):
        body = bytes(5 * 1024 * 1024 + 1)
        self.assertEqual(native.read_archive(native.write_archive({'a': body})), {'a': body})

    def test_merge_prefers_korean_and_ignores_case(self):
        merged, added = native.merge({'Graphics/A.png': b'ko', 'Data/x.exe': b'no'},
                                     {'Graphics/a.PNG': b'jp', 'Graphics/B.png': b'jp', 'Data/y.rvdata': b'jp'})
        self.assertEqual(merged, {'Graphics/A.png': b'ko', 'Graphics/B.png': b'jp'})
        self.assertEqual(added, ['Graphics/B.png'])

    def test_every_section_declares_utf8_and_blank_stays_blank(self):
        data, sections = native.native_scripts(fake_scripts(), 'test')
        self.assertEqual(len(sections), 177)
        self.assertEqual([s[1] for s in sections[:3]], [b'Web_Live', b'Web_Slot', b'Web_Boot'])
        for _, name, source in sections[:-1]:
            self.assertTrue(source.startswith(b'# encoding: UTF-8\n'), name)
        self.assertEqual(sections[-1][2], b'\r\n')
        self.assertEqual(sections[175][1], b'Main')
        self.assertEqual([zlib.decompress(s[2]) for s in old.marshal_load(data)], [s[2] for s in sections])

    def test_missing_picture_guard_follows_cache(self):
        _, sections = native.native_scripts(fake_scripts(), 'test')
        guarded = [name for _, name, source in sections if b'alias_method :web_guard_load_bitmap' in source]
        self.assertEqual(guarded, [b'Cache'])

    def test_boot_embeds_every_patch_verbatim(self):
        boot = native.boot_source('test').decode()
        for name in native.PATCHES:
            self.assertIn("<<'WEB_PATCH_%s')\n%sWEB_PATCH_%s\n" % (name.upper(), native.patch_text(name), name.upper()), boot)
        self.assertNotIn('#@PATCHES@', boot)
        self.assertEqual(native.PATCHES[-1], 'method_split')

    def test_app_selects_ruby3_with_legacy_syntax(self):
        _, sections = native.native_scripts(fake_scripts(), 'test')
        modern, calls = native.ruby_profile(sections)
        self.assertEqual(modern, [])
        self.assertIn('Web_Boot', calls)


if __name__ == '__main__':
    unittest.main()
