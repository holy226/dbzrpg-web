"""QA5의 로그·문서 교체·실제 캔버스 증거를 함께 검증한다. 게임 자료는 local 밖에 쓰지 않는다."""
import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path('local/feedback/qa5')
GROUPS = [('before-v2', ['import']), ('before-reimport', ['reimport']),
          ('before-migration', ['migration']), ('after', ['import', 'reimport', 'migration'])]


def canvas_check(image):
    rgb = image.convert('RGB')
    raw = rgb.tobytes()
    pixels = list(zip(raw[0::3], raw[1::3], raw[2::3]))
    fraction = sum(max(p) > 24 for p in pixels) / len(pixels)
    return {'width': rgb.width, 'height': rgb.height, 'nonDarkFraction': fraction,
            'colors': len(set(pixels)), 'visible': fraction > .01 and len(set(pixels)) > 1}


def main():
    # 검정 화면을 통과시키는 검증기 회귀를 먼저 차단한다.
    assert not canvas_check(Image.new('RGB', (16, 16), 'black'))['visible']
    rows, shots = [], []
    for group, scenarios in (GROUPS[-1:] if '--after-only' in sys.argv else GROUPS):
        results = json.loads((ROOT / group / 'results.json').read_text(encoding='utf-8'))
        for scenario in scenarios:
            for trial in range(1, 4):
                name = f'{scenario}-{trial}'
                matches = [r for r in results if r['id'] == name]
                assert len(matches) == 1, (group, name, '회차 누락/중복')
                result = matches[0]
                assert result['success'], (group, name, '초기화 실패')
                path = ROOT / group / name
                pre = json.loads((path / 'pre-start.json').read_text(encoding='utf-8'))
                final = json.loads((path / 'final.json').read_text(encoding='utf-8'))
                assert pre['memories'] == [], (group, name, '이전 실행기 잔존')
                assert all(w['terminated'] for w in pre['workers']), (group, name, '워커 잔존')
                assert pre['locks'] == {'held': [], 'pending': []}, (group, name, '쓰기 잠금 잔존')
                assert pre['files'] == [{'name': pre['active']['name'], 'size': pre['active']['size']}]
                if scenario != 'import':
                    old = json.loads((path / 'old.json').read_text(encoding='utf-8'))
                    assert old['active']['name'] != pre['active']['name'], (group, name, '교체되지 않은 active')
                if group == 'after':
                    assert result['automaticReloads'] == 1
                    assert not result['documentChangedDuringStart']
                current = '\n'.join(l for l in final['diagnostic'].splitlines() if not l.startswith('[이전 실행]'))
                assert 'Found display driver' in current
                assert not any(s in current for s in ['memory access out of bounds', 'Aborted(', 'Game threw an exception'])
                with Image.open(path / 'canvas.png') as image:
                    check = canvas_check(image)
                    assert check['visible'], (group, name, '검정/단색 화면')
                    shot = image.convert('RGB').resize((234, 176))
                rows.append({'group': group, **result, 'canvas': check})
                shots.append((f'{group}/{name}', shot))
    sheet = Image.new('RGB', (234 * 3, 202 * ((len(rows) + 2) // 3)), '#eeeeee')
    draw = ImageDraw.Draw(sheet)
    for i, (label, shot) in enumerate(shots):
        x, y = (i % 3) * 234, (i // 3) * 202
        draw.text((x + 4, y + 4), label, fill='black')
        sheet.paste(shot, (x, y + 24))
    sheet.save(ROOT / 'contact-sheet.png')
    (ROOT / 'verification.json').write_text(json.dumps({'passed': len(rows), 'rows': rows}, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'PASS: {len(rows)}회 로그·OPFS·워커·문서·캔버스 검증')


if __name__ == '__main__':
    main()
