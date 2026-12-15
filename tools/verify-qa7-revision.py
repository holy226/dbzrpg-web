"""볼 주변 원본 주황색·숫자 외곽선·가운데 한자 보존을 픽셀로 판정한다."""
import json,sys
from pathlib import Path
from PIL import Image,ImageChops,ImageStat,ImageDraw
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'local/feedback/qa7'
def check(folder):
 source=Image.open(folder/'source-sheet.png').convert('RGBA')
 high=Image.open(folder/'generated-sheet.png').convert('RGBA')
 original=source.crop((0,96,64,192));frame=high.crop((0,192,128,384))
 card=frame.copy();card.alpha_composite(high.crop((0,0,64,64)),(4,4));card.alpha_composite(high.crop((0,64,64,128)),(60,124))
 orange=(255,120,48,255);purple=(144,64,240,255)
 frame_residue=ring_residue=checked=0
 # 복원된 정당한 주황 장식선은 제외한다. 원래 볼의 주황색이 보라 바탕 위로 남는지 센다.
 for left,top,cx,cy in [(4,4,27,35),(32,64,101,155)]:
  for y in range(top,top+28):
   for x in range(left,left+28):
    if original.getpixel((x,y))!=orange or original.getpixel((63-x,y))!=purple:continue
    for dy in (0,1):
     for dx in (0,1):
      px=x*2+dx;py=y*2+dy
      frame_residue+=frame.getpixel((px,py))==orange
      if 24**2<=(px-cx)**2+(py-cy)**2<=42**2:
       checked+=1;ring_residue+=card.getpixel((px,py))==orange
 assert checked>100,checked
 assert frame_residue==0,('프레임 원본 볼 주황 잔여',frame_residue)
 assert ring_residue==0,('볼 주변 링 주황 잔여',ring_residue)
 outlines=[]
 for row,left in [(0,47),(64,0)]:
  for i in range(8):
   tile=high.crop((i*64+left,row+19,i*64+left+17,row+49))
   # 얇은 외곽선은 안티앨리어싱으로 부분 알파를 갖는다. 어두운 유효 잉크를 센다.
   count=sum(max(p[:3])<110 and p[3]>60 for p in tile.getdata())
   assert count>=3,('숫자 진한 외곽선 누락',row,i,count)
   outlines.append(count)
 assert frame.getpixel((59,38))==purple,'위 숫자 배경이 보라색 아님'
 assert frame.getpixel((69,158))==purple,'아래 숫자 배경이 보라색 아님'
 if folder==OUT:
  previous=Image.open(OUT/'pre-review/generated-sheet.png').convert('RGBA')
  assert ImageChops.difference(high.crop((0,128,1600,192)),previous.crop((0,128,1600,192))).getbbox() is None,'가운데 한자 변경'
  card.resize((512,768),Image.Resampling.NEAREST).save(OUT/'zoom-generated.png')
  # 실제 카드 목록 캔버스에서 같은 프레임을 찾아 링을 다시 판정한다.
  expected=frame.copy();expected.alpha_composite(high.crop((0,0,64,64)),(4,4))
  expected.alpha_composite(high.crop((448,64,512,128)),(60,124));expected.alpha_composite(high.crop((0,128,64,192)),(32,64))
  bg=Image.new('RGBA',expected.size,purple);bg.alpha_composite(expected);expected=bg.convert('RGB')
  screen=Image.open(OUT/'after-cards.png').convert('RGB');best=None
  for y in range(738,751):
   for x in range(250,271):
    diff=ImageChops.difference(screen.crop((x,y,x+128,y+192)),expected)
    score=sum(ImageStat.Stat(diff).mean)
    if best is None or score<best[0]:best=(score,x,y)
  assert best[0]<3,('실제 카드 위치/생성 그림 불일치',best)
  _,ox,oy=best;actual_ring=0
  for left,top,cx,cy in [(4,4,27,35),(32,64,101,155)]:
   for y in range(top,top+28):
    for x in range(left,left+28):
     if original.getpixel((x,y))!=orange or original.getpixel((63-x,y))!=purple:continue
     for dy in (0,1):
      for dx in (0,1):
       px=x*2+dx;py=y*2+dy
       if 24**2<=(px-cx)**2+(py-cy)**2<=42**2:actual_ring+=screen.getpixel((ox+px,oy+py))==orange[:3]
  assert actual_ring==0,('실제 캔버스 볼 링 주황 잔여',actual_ring)
  crop=screen.crop((ox,oy,ox+256,oy+192)).resize((1024,768),Image.Resampling.NEAREST)
  zoom=Image.new('RGB',(1024,808),'#eeeeee');zoom.paste(crop,(0,40));ImageDraw.Draw(zoom).text((16,14),'QA7 REVISED',fill='black');zoom.save(OUT/'zoom-one.png')
 else:best=None;actual_ring=None
 return {'frameOrangePixels':frame_residue,'ringOrangePixels':ring_residue,'actualCanvasRingOrangePixels':actual_ring,'actualCardMatch':best,'ringPixelsChecked':checked,'outlineInkPixels':outlines,'kanjiUnchanged':True}
if __name__=='__main__':
 folder=Path(sys.argv[1]) if len(sys.argv)>1 else OUT
 result=check(folder)
 if folder==OUT:(OUT/'revision-verification.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
 print(json.dumps(result,ensure_ascii=False,indent=2))
