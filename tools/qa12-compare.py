"""코어 캡처의 잉크 높이와 비대상 화면 픽셀을 비교한다."""
import json
from pathlib import Path
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1] / 'local/feedback/qa12'


def load(mode, tag):
    return Image.open(ROOT / mode / f'{mode}-{tag}.png').convert('RGB')


def ink(image, box):
    area = image.crop(box)
    mask = Image.eval(area.convert('L'), lambda v: 255 if v < 60 else 0)
    return mask.getbbox()


result = {'unchanged': {}, 'ink': {}}
for tag in ['status', 'cards', 'anime']:
    difference = ImageChops.difference(load('before', tag), load('after', tag))
    count = sum(any(pixel) for pixel in difference.get_flattened_data())
    result['unchanged'][tag] = {'differentPixels': count, 'bounds': difference.getbbox()}

before = Image.open(ROOT / 'after/before-skill-text.png').convert('RGB')
after = Image.open(ROOT / 'after/after-skill-text.png').convert('RGB')
difference = ImageChops.difference(before, after)
result['unchanged']['skill-text'] = {'differentPixels': sum(any(p) for p in difference.get_flattened_data()), 'bounds': difference.getbbox()}

for tag, box in [('msg1', (320, 730, 1210, 789)), ('story1', (30, 390, 1250, 444))]:
    a, b = ink(load('before', tag), box), ink(load('after', tag), box)
    result['ink'][tag] = {'before': a, 'after': b, 'heightRatio': (b[3] - b[1]) / (a[3] - a[1])}

for tag in ['msg1', 'msg2', 'msg3', 'story1', 'story2']:
    a, b = load('before', tag), load('after', tag)
    comparison = Image.new('RGB', (2560, 960))
    comparison.paste(a, (0, 0)); comparison.paste(b, (1280, 0))
    comparison.save(ROOT / f'compare-{tag}.png')

(ROOT / 'comparison.json').write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf8')
print(json.dumps(result, ensure_ascii=False, indent=2))
assert all(v['differentPixels'] == 0 for v in result['unchanged'].values()), '비대상 화면 픽셀이 달라졌습니다.'
