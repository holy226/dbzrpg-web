"""phase8 실제 스크린숏에서 글자만 자르고 정수배 확대하여 그림자를 비교한다."""
import argparse
import hashlib
import json
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
REGIONS = {
    'title': (260, 350, 137, 105),
    'options': (25, 120, 335, 145),
    'dialogue': (12, 193, 355, 94),
    'dialogue-shadow-on': (12, 193, 355, 94),
    'title-basic': (260, 350, 137, 105),
}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory')
    parser.add_argument('--scale', type=int, default=3)
    args = parser.parse_args()
    directory = (ROOT / args.directory).resolve()
    if not directory.is_relative_to((ROOT / 'local').resolve()):
        parser.error('결과 경로는 작업 폴더 local/ 아래여야 합니다.')
    if not 2 <= args.scale <= 6:
        parser.error('확대 배율은 2부터 6까지의 정수여야 합니다.')
    report = json.loads((directory / 'verification.json').read_text(encoding='utf-8'))
    destination = directory / 'text-crops'
    destination.mkdir(exist_ok=True)
    manifest = {'설명': '실제 화면 PNG를 자른 뒤 최근접 보간으로 정수배 확대했다. 글자나 그림자를 보정하지 않았다.',
                'sourceViewportCss': report['viewport'], 'sourceDpr': report['dpr'],
                'logicalGameSize': [640, 480], 'app': report.get('app'), 'referenceOff': report.get('referenceOff'), 'scale': args.scale, 'interpolation': 'nearest', 'crops': {}}
    for scene, (x, y, width, height) in REGIONS.items():
        source = directory / (scene + '.png')
        if not source.exists() or scene not in report['shots']:
            continue
        screenshot = Image.open(source).convert('RGB')
        rect = report['shots'][scene]['canvas']['rect']
        dpr = report['shots'][scene]['dpr']
        sx, sy = rect['width'] * dpr / 640, rect['height'] * dpr / 480
        box = (math.floor(rect['x'] * dpr + x * sx), math.floor(rect['y'] * dpr + y * sy),
               math.ceil(rect['x'] * dpr + (x + width) * sx), math.ceil(rect['y'] * dpr + (y + height) * sy))
        if not (0 <= box[0] < box[2] <= screenshot.width and 0 <= box[1] < box[3] <= screenshot.height):
            raise ValueError('크롭 좌표가 원본 밖입니다: ' + scene)
        crop = screenshot.crop(box)
        enlarged = crop.resize((crop.width * args.scale, crop.height * args.scale), Image.Resampling.NEAREST)
        raw_path = destination / (scene + '-text-crop.png')
        scaled_path = destination / (scene + '-text-' + str(args.scale) + 'x.png')
        crop.save(raw_path)
        enlarged.save(scaled_path)
        original_source = (ROOT / report['shots'][scene].get('referenceOff', str(directory.relative_to(ROOT))) / source.name).resolve()
        if digest(original_source) != digest(source):
            raise ValueError('reference screenshot mismatch: ' + scene)
        manifest['crops'][scene] = {'source': source.name, 'sourceSha256': digest(source),
            'originalSource': str(original_source.relative_to(ROOT)),
            'sourceSizePixels': list(screenshot.size), 'sourceBoxPixelsLTRB': list(box),
            'logicalBoxXYWH': [x, y, width, height], 'canvasRectCss': rect,
            'crop': raw_path.name, 'cropSizePixels': list(crop.size), 'cropSha256': digest(raw_path),
            'enlarged': scaled_path.name, 'enlargedSizePixels': list(enlarged.size),
            'enlargedSha256': digest(scaled_path)}
    off = manifest['crops'].get('dialogue')
    on = manifest['crops'].get('dialogue-shadow-on')
    if off and on:
        left = Image.open(destination / off['enlarged']).convert('RGB')
        right = Image.open(destination / on['enlarged']).convert('RGB')
        if left.size != right.size or off['sourceBoxPixelsLTRB'] != on['sourceBoxPixelsLTRB']:
            raise ValueError('그림자 비교 두 크롭은 같은 좌표와 크기여야 합니다.')
        comparison = Image.new('RGB', (left.width * 2 + 16, left.height + 56), 'white')
        comparison.paste(left, (0, 56))
        comparison.paste(right, (left.width + 16, 56))
        font = ImageFont.truetype(str(ROOT / 'app/public/fonts/NotoSansKR-Regular.ttf'), 30)
        draw = ImageDraw.Draw(comparison)
        draw.text((12, 6), '그림자 끔 (기본)', font=font, fill='black')
        draw.text((left.width + 28, 6), '그림자 켬', font=font, fill='black')
        comparison_path = destination / 'shadow-comparison.png'
        comparison.save(comparison_path)
        manifest['comparison'] = {'file': comparison_path.name, 'left': off['enlarged'],
            'right': on['enlarged'], 'sha256': digest(comparison_path), 'sizePixels': list(comparison.size)}
    (destination / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps({'directory': str(destination.relative_to(ROOT)), 'crops': len(manifest['crops']),
                      'comparison': 'comparison' in manifest}, ensure_ascii=True))


if __name__ == '__main__':
    main()
