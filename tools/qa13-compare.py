"""실제 코어 캡처에서 선택 상태, 숫자 정렬, 비대상 화면을 비교한다."""
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

ROOT=Path(__file__).resolve().parents[1]/'local/feedback/qa13'

def load(mode,tag):
    path=ROOT/mode/(mode+'-'+tag+'.png')
    if not path.exists():
        path=ROOT/mode/('after-'+tag+'.png')
    return Image.open(path).convert('RGB')

def diff(a,b):
    d=ImageChops.difference(a,b)
    return {'differentPixels':sum(any(p) for p in d.get_flattened_data()),'bounds':d.getbbox()}

def ink(image,box):
    return image.crop(box).convert('L').point(lambda p:255 if p<60 else 0).getbbox()

result={'unchanged':{},'selection':{},'ink':{}}
for tag in ['status','cards','anime','skill-text','msg1','msg2','msg3','story1','story2']:
    result['unchanged'][tag]=diff(load('before',tag),load('after',tag))
for label,box in [('battle-card-art',(0,690,1280,960)),('item-count1',(350,260,450,380)),('item-count2',(750,260,850,380)),('item-count3',(1150,260,1270,380)),('item-credit',(1000,0,1280,220))]:
    result['unchanged'][label]=diff(load('before','battle-items').crop(box),load('after','battle-items').crop(box))
for mode in ['before','after']:
    for row in [0,3,4]:
        # 커서의 x 영역을 제외한 기술명·숫자 전체가 선택 상태에 무관해야 한다.
        result['selection'][mode+str(row)]=diff(load(mode,'menu0').crop((80,518,600,780)),load(mode,'menu'+str(row)).crop((80,518,600,780)))
for row in [0,3,4]:
    a,b=load('before','menu'+str(row)),load('after','menu'+str(row))
    result['unchanged']['costs'+str(row)]=diff(a.crop((500,518,600,780)),b.crop((500,518,600,780)))
for row in range(5):
    box=(80,518+row*48,400,566+row*48)
    a,b=ink(load('before','menu3'),box),ink(load('after','menu3'),box)
    result['ink'][str(row)]={'before':a,'after':b,'heightRatio':(b[3]-b[1])/(a[3]-a[1])}
for tag in ['menu0','menu3','menu4','tactics','status','cards','battle-items','anime','skill-text','msg1','msg2','msg3','story1','story2']:
    a,b=load('before',tag),load('after',tag)
    canvas=Image.new('RGB',(2560,990),'white')
    draw=ImageDraw.Draw(canvas);draw.text((12,8),'BEFORE',fill='black');draw.text((1292,8),'AFTER',fill='black')
    canvas.paste(a,(0,30));canvas.paste(b,(1280,30));canvas.save(ROOT/('compare-'+tag+'.png'))
(ROOT/'comparison.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps(result,ensure_ascii=False,indent=2))
assert all(v['differentPixels']==0 for v in result['unchanged'].values()),'비대상 화면 또는 소모 KI 픽셀 변경'
assert all(v['differentPixels']==0 for v in result['selection'].values()),'선택 상태에 따른 기술명 크기·위치 변경'
