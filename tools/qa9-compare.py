"""실제 코어 캡처 비교와 기존 카드 시트 픽셀 보존 검증."""
import json
from pathlib import Path
from PIL import Image,ImageChops,ImageDraw,ImageFont
out=Path(__file__).resolve().parents[1]/'local/feedback/qa9'
before=Image.open(out/'before-sheet.png').convert('RGBA')
after=Image.open(out/'after-sheet.png').convert('RGBA')
assert before.width==after.width and after.height==before.height+68
changed=sum(a!=b for a,b in zip(before.getdata(),after.crop((0,0,before.width,before.height)).getdata()))
assert changed==0,changed
old=Image.open(out/'status-before.png').convert('RGB');new=Image.open(out/'status-after.png').convert('RGB')
font=ImageFont.truetype(str(out.parents[2]/'app/public/fonts/NotoSansKR-Regular.ttf'),24)
canvas=Image.new('RGB',(1280,870),'#eff2f6');draw=ImageDraw.Draw(canvas)
for image,x,label in [(old,30,'변경 전'),(new,670,'변경 후')]:
    draw.text((x,10),label,font=font,fill='#172033')
    canvas.paste(image.crop((0,0,560,480)),(x,50))
    canvas.paste(image.crop((16,152,168,232)).resize((608,320),Image.Resampling.NEAREST),(x,540))
canvas.save(out/'compare-status-badge.png')
# 상태 표기의 원래 64×32 영역 밖은 전후 동일해야 한다.
masked_old=old.copy();masked_new=new.copy()
ImageDraw.Draw(masked_old).rectangle((24,160,151,223),fill='black')
ImageDraw.Draw(masked_new).rectangle((24,160,151,223),fill='black')
outside=sum(a!=b for a,b in zip(masked_old.getdata(),masked_new.getdata()))
assert outside==0,outside
result={'originalSheetSize':before.size,'newSheetSize':after.size,'existingSheetChangedPixels':changed,'statusOutsideBadgeChangedPixels':outside}
(out/'pixel-preservation.json').write_text(json.dumps(result,indent=2),encoding='utf8');print(json.dumps(result))

# 실제 카드 목록 화면도 이전 QA8 코어 캡처와 대조한다. 점멸 커서만 별도 집계한다.
reference=out.parents[0]/'qa8/after-cards.png'
card_before=Image.open(reference).convert('RGBA');card_after=Image.open(out/'cards-before.png').convert('RGBA')
assert card_before.size==card_after.size
card_raw=sum(a!=b for a,b in zip(card_before.getdata(),card_after.getdata()))
ImageDraw.Draw(card_before).rectangle((32,268,63,299),fill='black')
ImageDraw.Draw(card_after).rectangle((32,268,63,299),fill='black')
card_stable=sum(a!=b for a,b in zip(card_before.getdata(),card_after.getdata()))
assert card_stable==0,card_stable
result.update(cardScreenReference=str(reference),cardScreenChangedPixels=card_raw,cardScreenOutsideBlinkCursorChangedPixels=card_stable,blinkCursorRect=[32,268,32,32])
(out/'pixel-preservation.json').write_text(json.dumps(result,indent=2),encoding='utf8');print(json.dumps(result))
