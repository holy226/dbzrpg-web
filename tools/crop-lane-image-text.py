"""실제 게임 캡처의 같은 논리 좌표를 잘라 3배 확대한다. 결과는 local/에만 쓴다."""
import hashlib
import json
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
DIRECTORY = ROOT / 'local/feedback/lane-image-text'
SCENES = {
    'title-menu': ('before', (260, 350, 137, 105)),
    'menu': ('baseline-seeded', (152, 350, 460, 110)),
    'status': ('baseline-seeded', (4, 105, 265, 270)),
}


def crop(folder, scene, box):
    source = DIRECTORY / folder / (scene + '.png')
    record = json.loads((source.parent / 'verification.json').read_text(encoding='utf-8-sig'))['shots'][scene]
    if record['dpr'] != 3:
        raise ValueError('DPR3 증거가 아님: ' + str(source))
    original = Image.open(source).convert('RGB')
    original_capture = record.get('originalCapture')
    if original_capture and source.read_bytes() != (source.parent / original_capture).read_bytes():
        raise ValueError('파일 이름을 바로잡은 캡처의 원본 바이트 불일치')
    if original.size != (1170, 2532):
        raise ValueError('390×844 DPR3 원본 크기 불일치')
    rect = record['canvas']['rect']
    x, y, width, height = box
    sx, sy = rect['width'] * 3 / 640, rect['height'] * 3 / 480
    bounds = (math.floor(rect['x'] * 3 + x * sx), math.floor(rect['y'] * 3 + y * sy),
              math.ceil(rect['x'] * 3 + (x + width) * sx), math.ceil(rect['y'] * 3 + (y + height) * sy))
    result = original.crop(bounds)
    destination = DIRECTORY / 'text-crops'
    destination.mkdir(exist_ok=True)
    name = folder + '-' + scene
    result.save(destination / (name + '.png'))
    enlarged = result.resize((result.width * 3, result.height * 3), Image.Resampling.NEAREST)
    enlarged.save(destination / (name + '-3x.png'))
    return enlarged, {'source': str(source.relative_to(ROOT)), 'originalCapture': original_capture, 'sourceSha256': hashlib.sha256(source.read_bytes()).hexdigest(),
                      'logicalXYWH': box, 'physicalLTRB': bounds, 'crop': name + '.png', 'enlarged': name + '-3x.png'}


def main():
    manifest = {'설명': '원본 PNG의 같은 게임 좌표를 자른 뒤 최근접 보간으로 3배 확대했다. 글자 보정·합성 없음.', 'comparisons': []}
    font = ImageFont.truetype(str(ROOT / 'app/public/fonts/NotoSansKR-Regular.ttf'), 28)
    for scene, (baseline, box) in SCENES.items():
        before, before_info = crop(baseline, scene, box)
        for mode in ['high', 'basic']:
            after, after_info = crop('final-' + mode, scene, box)
            if before.size != after.size:
                raise ValueError('비교 크기 불일치')
            comparison = Image.new('RGB', (before.width * 2 + 16, before.height + 48), 'white')
            comparison.paste(before, (0, 48))
            comparison.paste(after, (before.width + 16, 48))
            draw = ImageDraw.Draw(comparison)
            draw.text((8, 4), '변경 전', font=font, fill='black')
            draw.text((before.width + 24, 4), '변경 후 · ' + ('고화질' if mode == 'high' else '기본'), font=font, fill='black')
            filename = scene + '-' + mode + '-comparison.png'
            comparison.save(DIRECTORY / 'text-crops' / filename)
            manifest['comparisons'].append({'scene': scene, 'mode': mode, 'before': before_info, 'after': after_info, 'file': filename})
    (DIRECTORY / 'text-crops/manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({'comparisons': len(manifest['comparisons'])}))


if __name__ == '__main__':
    main()
