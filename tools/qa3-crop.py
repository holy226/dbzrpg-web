"""실행 캡처의 같은 영역을 나란히 놓아 전후를 대조한다."""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / 'local/feedback/qa3'
for scene, box in [('status',(0,0,560,740)),('cards',(20,250,1270,370)),
                   ('battle',(0,0,1280,960)),('scouter',(0,0,1280,960)),
                   ('face',(0,500,1280,960))]:
    images = [Image.open(OUT/(prefix+'-'+scene+'.png')).crop(box).convert('RGB')
              for prefix in ['before','after']]
    w,h=images[0].size
    panel=Image.new('RGB',(w*2,h+24),'white')
    draw=ImageDraw.Draw(panel)
    for index, image in enumerate(images):
        panel.paste(image,(index*w,24)); draw.text((index*w+8,5),['before','after'][index],fill='black')
    panel.save(OUT/('compare-'+scene+'.png'))
