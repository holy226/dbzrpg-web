"""FreeType의 실제 family/렌더링을 기준으로 별칭 경로 회귀를 검증한다."""
import unittest
import re
from PIL import ImageFont
from fontTools.ttLib import TTFont
import phase1_build as build


class FontPathTests(unittest.TestCase):
    def test_every_substitution_targets_native_freetype_family(self):
        font = ImageFont.truetype(str(build.ROOT / 'app/public/fonts/NotoSansKR-Regular.ttf'), 32)
        native_family, style = font.getname()
        self.assertEqual(native_family, 'Noto Sans KR')
        self.assertEqual(style, 'Regular')
        substitutions = dict(s.split('>', 1) for s in build.font_substitutions())
        self.assertEqual(substitutions['Arial'], native_family)
        self.assertEqual(substitutions['Galmuri11 Regular'], native_family)
        self.assertEqual(substitutions['Galmuri11'], native_family)
        self.assertEqual(substitutions['Ume Gothic'], native_family)
        self.assertEqual(set(substitutions.values()), {native_family})

    def test_default_uses_native_family_instead_of_sfnt_only_alias(self):
        source = (build.ROOT / 'patches/font.rb').read_text(encoding='utf-8-sig')
        family = re.search(r'Font.default_name = "([^"]+)"', source).group(1)
        font = ImageFont.truetype(str(build.ROOT / 'app/public/fonts/NotoSansKR-Regular.ttf'), 32)
        self.assertEqual(family, font.getname()[0])

    def test_shipped_font_covers_hangul_and_previously_missing_characters(self):
        with TTFont(build.ROOT / 'app/public/fonts/NotoSansKR-Regular.ttf') as font:
            cmap = font.getBestCmap()
            self.assertFalse(set(range(0xAC00, 0xD7A4)) - set(cmap))
            for character in 'あア戻働闘≒':
                self.assertIn(ord(character), cmap)
                self.assertGreater(font['glyf'][cmap[ord(character)]].numberOfContours, 0)
            self.assertNotIn('fvar', font)
            self.assertEqual(font['OS/2'].usWeightClass, 400)

    def test_font_rasterizes_at_sizes_used_by_game(self):
        for size in [17, 18, 20, 22, 24, 32]:
            with self.subTest(size=size):
                font = ImageFont.truetype(str(build.ROOT / 'app/public/fonts/NotoSansKR-Regular.ttf'), size)
                self.assertIsNotNone(font.getmask('00:00 \ud55c\uae00 \u3042\u30a2 \u2605').getbbox())


if __name__ == '__main__':
    unittest.main()
