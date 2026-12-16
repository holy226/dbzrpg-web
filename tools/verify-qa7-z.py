"""원판 Z 모양·팔레트와 주황 방어 볼을 실제 생성 PNG에서 검증한다."""
import json,sys
from pathlib import Path
from PIL import Image,ImageChops,ImageDraw
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'local/feedback/qa7'
BLACK=(0,0,0,255);VIOLET=(131,0,243,255)
def enlarged(image):
 w,h=image.size;result=Image.new('RGBA',(w*2,h*2))
 def at(x,y):return image.getpixel((max(0,min(w-1,x)),max(0,min(h-1,y))))
 for y in range(h):
  for x in range(w):
   b,d,e,f,g=at(x,y-1),at(x-1,y),at(x,y),at(x+1,y),at(x,y+1)
   values=[d if d==b and d!=g and b!=f else e,f if b==f and b!=d and f!=g else e,d if d==g and d!=b and g!=f else e,f if g==f and d!=g and b!=f else e]
   for i,v in enumerate(values):result.putpixel((x*2+i%2,y*2+i//2),v)
 return result
def check(folder):
 source=Image.open(folder/'source-sheet.png').convert('RGBA');high=Image.open(folder/'generated-sheet.png').convert('RGBA')
 glyph=source.crop((232,40,248,56))
 assert glyph.tobytes()==source.crop((232,8,248,24)).tobytes(),'원판 위·아래 Z 불일치'
 assert {p for p in glyph.getdata() if p[3]}=={BLACK,VIOLET}
 expanded=enlarged(glyph);target=Image.new('RGBA',(28,28))
 # 원본 픽셀 중심에 따른 정수 최근접 규칙. PIL의 소수 배율 반올림에 의존하지 않는다.
 for y in range(28):
  for x in range(28):target.putpixel((x,y),expanded.getpixel((((2*x+1)*32)//56,((2*y+1)*32)//56)))
 matched=[];labels=[]
 for row,cx in [(0,23),(64,41)]:
  # 볼 안의 28×28 로고에서 불투명 원판 픽셀을 모두 대조한다.
  x0=448+cx-14;y0=row+17;pixels=0
  for y in range(28):
   for x in range(28):
    p=target.getpixel((x,y))
    if p[3]:
     assert high.getpixel((x0+x,y0+y))==p,('Z 도트/색 불일치',row,x,y)
     pixels+=1
  matched.append(pixels)
  left=47 if row==0 else 0
  label=high.crop((448+left,row+20,448+left+17,row+49))
  colors={p for p in label.getdata() if p[3]>0}
  assert BLACK in colors and VIOLET in colors,('옆 Z 원판 팔레트 누락',row)
  assert all(p in (BLACK,VIOLET) for p in colors),('옆 Z 폰트/다른 색 잔여',row,colors)
  labels.append(sum(p[3]>0 for p in label.getdata()))
 warm=[];dark=[]
 for i in range(8):
  tile=high.crop((i*64,64,i*64+64,128))
  count=sum(1 for y in range(13,50) for x in range(23,60) if (x-41)**2+(y-31)**2<=18**2 and (lambda p:p[0]>p[1]>p[2] and p[0]>120)(tile.getpixel((x,y))))
  assert count>300,('방어 볼 주황 그라데이션 누락',i,count);warm.append(count)
  if i<7:
   count=sum(p==BLACK for p in tile.crop((28,18,54,44)).getdata());assert count>10,('방어 한자숫자 검정 누락',i,count);dark.append(count)
 if folder==OUT:
  old=Image.open(OUT/'pre-z-orange/generated-sheet.png').convert('RGBA')
  assert high.crop((0,0,448,64)).tobytes()==old.crop((0,0,448,64)).tobytes(),'위 별·볼·숫자 1~7 변경'
  assert high.crop((0,128,1600,192)).tobytes()==old.crop((0,128,1600,192)).tobytes(),'가운데 한자 변경'
  # 실제 카드 목록의 첫 카드(아래 Z)와 마지막 카드(위 Z)를 확대한다.
  screen=Image.open(OUT/'after-cards.png').convert('RGB')
  zoom=Image.new('RGB',(1024,808),'#eeeeee');d=ImageDraw.Draw(zoom)
  for i,x in enumerate((256,896)):
   zoom.paste(screen.crop((x,740,x+128,932)).resize((512,768),Image.Resampling.NEAREST),(i*512,40))
  d.text((16,14),'ORIGINAL Z / ORANGE GUARD',fill='black');zoom.save(OUT/'zoom-one.png')
  before=Image.open(OUT/'pre-z-orange/after-cards.png').convert('RGB')
  panel=Image.new('RGB',(2560,1000),'#eeeeee');d=ImageDraw.Draw(panel)
  for i,(im,label) in enumerate(((before,'PREVIOUS QA7'),(screen,'ORIGINAL Z / ORANGE GUARD'))):
   panel.paste(im,(i*1280,40));d.text((i*1280+16,14),label,fill='black')
  panel.save(OUT/'compare-z-orange.png')
 result={'insideZMatchingSourcePixels':matched,'originalZLabelPixels':labels,'warmGuardPixels':warm,'blackGuardNumeralPixels':dark,'upperStarsUnchanged':True,'centerKanjiUnchanged':True}
 return result
if __name__=='__main__':
 folder=Path(sys.argv[1]) if len(sys.argv)>1 else OUT
 result=check(folder)
 if folder==OUT:(OUT/'z-verification.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
 print(json.dumps(result,ensure_ascii=False,indent=2))
