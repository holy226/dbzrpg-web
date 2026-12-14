"""FreeType의 실제 family/렌더링을 기준으로 별칭 경로 회귀를 검증한다."""
import unittest
import re
from PIL import ImageFont
import phase1_build as build


class FontPathTests(unittest.TestCase):
    def test_every_substitution_targets_native_freetype_family(self):
        font = ImageFont.truetype(str(build.ROOT / 'vendor/fonts/Galmuri11.ttf'), 32)
        native_family, style = font.getname()
        self.assertEqual(native_family, 'Galmuri11')
        self.assertEqual(style, 'Regular')
        substitutions = dict(s.split('>', 1) for s in build.font_substitutions())
        self.assertEqual(substitutions['Arial'], native_family)
        self.assertEqual(substitutions['Galmuri11 Regular'], native_family)
        self.assertEqual(substitutions['Ume Gothic'], native_family)
        self.assertEqual(set(substitutions.values()), {native_family})

    def test_default_uses_native_family_instead_of_sfnt_only_alias(self):
        source = (build.ROOT / 'patches/font.rb').read_text(encoding='utf-8-sig')
        family = re.search(r'Font.default_name = "([^"]+)"', source).group(1)
        font = ImageFont.truetype(str(build.ROOT / 'vendor/fonts/Galmuri11.ttf'), 32)
        self.assertEqual(family, font.getname()[0])

    def test_font_rasterizes_at_sizes_used_by_game(self):
        for size in [17, 18, 20, 22, 24, 32]:
            with self.subTest(size=size):
                font = ImageFont.truetype(str(build.ROOT / 'vendor/fonts/Galmuri11.ttf'), size)
                self.assertIsNotNone(font.getmask('00:00').getbbox())


if __name__ == '__main__':
    unittest.main()
