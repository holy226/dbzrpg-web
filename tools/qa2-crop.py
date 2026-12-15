"""실제 캡처에서 동일한 좌표의 전후 크롭을 확대한다."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'local/feedback/qa2'
font=ImageFont.truetype(str(ROOT/'app/public/fonts/NotoSansKR-Regular.ttf'),24)
for scene,rect in [('field',(144,370,528,466)),('status',(0,72,80,116))]:
    crops=[]
    for version in ['before','after']:
        image=Image.open(OUT/(version+'-'+scene+'.png')).convert('RGB')
        scale=image.width/640
        crop=image.crop(tuple(round(p*scale) for p in rect))
        crop=crop.resize((rect[2]*3-rect[0]*3,rect[3]*3-rect[1]*3),Image.Resampling.NEAREST)
        crop.save(OUT/(version+'-'+scene+'-crop.png')); crops.append(crop)
    panel=Image.new('RGB',(crops[0].width,crops[0].height*2+72),'white'); draw=ImageDraw.Draw(panel)
    for i,label in enumerate(['원본 그림','Noto 폰트로 다시 그리기']):
        top=i*(crops[0].height+36)
        draw.text((4,top),label,font=font,fill='black'); panel.paste(crops[i],(0,top+36))
    panel.save(OUT/('compare-'+scene+'.png'))
print('QA2 crops saved')
