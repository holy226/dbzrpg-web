"""원본 그림의 문자 영역을 읽기 전용으로 꺼내 로컬 대조용으로 보관한다."""
import io
import json
from pathlib import Path
from PIL import Image
from phase1_build import read_rgssad

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'local/feedback/qa3'
NAMES = {'数字英語': 'numbers', 'カード関係': 'cards', 'メニュー文字関係': 'menu'}
paths = {'Graphics/Pictures/' + n + '.png' for n in NAMES}
for name, data in read_rgssad(ROOT.parent / 'rpg-web/local/kopatch/Game.rgss2a', paths):
    Image.open(io.BytesIO(data)).save(OUT / ('source-' + NAMES[Path(name).stem] + '.png'))

routes = [
    {'priority':1,'scene':'카드·상점','route':'output_mozi → $tec_mozi.change_tone → contents.blt',
     'source':'문자 시트 16px 조합','before':'재착색 때 get_pixel/set_pixel로 저해상도 복귀',
     'after':'매핑된 문자 조합만 Noto로 재착색','evidence':'compare-cards.png'},
    {'priority':1,'scene':'상태·필살기·전투 HP/KI','route':'数字英語 → Bitmap.blt',
     'source':'(digit*16,0,16,16), (digit*8,160,8,8), (digit*8,168,8,16)',
     'before':'칸별 가운데 정렬로 80의 표시 간격 9px',
     'after':'연속 숫자 전체 오른쪽 정렬, 표시 간격 1px','evidence':'compare-status.png'},
    {'priority':2,'scene':'필드·상태·카드·전투의 유파','route':'カード関係 → Bitmap.blt',
     'source':'(index*32,64,32,32)', 'before':'Noto regular',
     'after':'Noto bold, 24자 경계·투명도·폰트 복원 검사','evidence':'compare-status.png'},
    {'priority':2,'scene':'전투 명령·결과·데미지','route':'메뉴 문자·output_mozi·数字英語 효과 행',
     'before':'기존 image_text.rb의 Noto 경로', 'after':'그 경로 유지',
     'evidence':'after-battle.png, after-result.png, after-damage.png'},
    {'priority':3,'scene':'스카우터','route':'数字英語 → Sprite.bitmap/src_rect',
     'source':'(digit*16,0,16,16)','after':'기존 Noto 시트 사용, Sprite 사이 16px 간격은 남음',
     'evidence':'after-scouter.png'},
    {'priority':3,'scene':'특수 카드 연출','route':'カード関係의 Sprite/src_rect·주황색 행·반투명 blt',
     'source':'64행의 불투명 Bitmap.blt 이외',
     'after':'원본 경로 유지. 모든 특수 연출의 실제 출현은 이번 순회에서 확인하지 못함'},
]
(OUT/'routes.json').write_text(json.dumps(routes,ensure_ascii=False,indent=2),encoding='utf8')
