"""시험 화면을 한 장으로 모은다. 사용: python tools/native-sheet.py <실행 이름> [열 수]"""
from pathlib import Path
import sys
from PIL import Image
folder, columns = Path('local/native/runs') / sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 4
shots = sorted(p for p in folder.glob('*.png') if p.name != 'sheet.png')
sheet = Image.new('RGB', (columns * 480, -(-len(shots) // columns) * 360))
for index, path in enumerate(shots):
    sheet.paste(Image.open(path).convert('RGB').resize((480, 360)), (index % columns * 480, index // columns * 360))
sheet.save(folder / 'sheet.png')
