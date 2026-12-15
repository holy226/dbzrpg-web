"""실제 코어의 캡처·매핑·성능 로그와 브라우저 생성 PNG를 검증한다."""
import json,re,statistics,sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageChops
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'local/feedback/qa7'

def regions(skin,attack):
 x=0;y=0 if attack else 32;w=h=32
 if attack and skin in (3,4):y=272 if skin==3 else 304
 if skin==5:y=336 if attack else 368
 if skin==6:x=254;y=400 if attack else 420;w=24;h=20
 if skin>=7:x=446 if skin==7 else 670;y=400 if attack else 424;w=28;h=24
 return [(x+w*i,y,w,h) for i in range(8)]

def main():
 result=json.loads((OUT/'result.json').read_text(encoding='utf8'))
 assert result.get('done') and not result['errors'],result
 assert result['savesUnchanged']
 assert len(result['shots'])==10,result['shots']
 assert all(s['canvas']=={'width':1280,'height':960} for s in result['shots'])
 log=(OUT/'console.txt').read_text(encoding='utf8')
 assert not re.search('memory access out of bounds|Game threw an exception',log,re.I)
 rows=re.findall(r'\[QA7_MAP\] skin=(\d+) index=(\d+) value=(\w+) attack=([\d,]+) guard=([\d,]+)',log)
 assert len(rows)==64,len(rows)
 for skin,index,value,a,g in rows:
  skin=int(skin);index=int(index)
  assert value==('Z' if index==7 else str(index+1))
  assert tuple(map(int,a.split(',')))==regions(skin,True)[index]
  assert tuple(map(int,g.split(',')))==regions(skin,False)[index]
 perf={}
 for mode in ('before','after'):
  match=re.search(r'\[QA7_PERF_BEGIN\] '+mode+r'.*?\[QA7_PERF_END\] '+mode+r' seconds=([\d.]+) frames=(\d+) redraws=(\d+) restarts=(\d+)',log,re.S)
  assert match,mode
  elapsed,frames,redraws,restarts=map(float,match.groups())
  if mode=='after' and '--revision' not in sys.argv:assert elapsed>=600 and restarts>=5
  # 장면 초기화가 포함된 전체 처리량과 2초 프레임 표본을 분리한다.
  samples=[int(f)*1000/float(ms) for f,ms in re.findall(r'\[QA7_FRAME\] \[WP_FRAME\] mode='+mode+r' frames=(\d+) ms=([\d.]+) scene=Scene_Db_Battle',match.group(0))]
  perf[mode]={'seconds':elapsed,'frames':frames,'redraws':redraws,'restarts':restarts,'overallFps':frames/elapsed,'sampleMedianFps':statistics.median(samples),'samples':len(samples),'wasmMiB':sorted(set(map(int,re.findall(r'WASM 메모리 (\d+)MB',match.group(0)))))}
 source=Image.open(OUT/'source-sheet.png').convert('RGBA');high=Image.open(OUT/'generated-sheet.png').convert('RGBA')
 assert high.size==(source.width*2,source.height*2)
 nearest=source.resize(high.size,Image.Resampling.NEAREST)
 # 변경 영역 외 픽셀은 RGBA를 합성해서 비교한다(투명 픽셀의 숨은 RGB는 무관하다).
 def solid(im):
  bg=Image.new('RGBA',im.size,(255,255,255,255));bg.alpha_composite(im);return bg.convert('RGB')
 difference=ImageChops.difference(solid(nearest),solid(high))
 mask=Image.new('L',high.size,255);draw=ImageDraw.Draw(mask)
 for skin in range(1,9):
  for attack in (True,False):
   for x,y,w,h in regions(skin,attack):draw.rectangle((x*2,y*2,(x+w)*2-1,(y+h)*2-1),fill=0)
 for i in range(25):
  if i!=6:draw.rectangle((i*64,128,i*64+63,191),fill=0)
 # 검토 수정: 원본 볼 외곽선이 있던 프레임 내부만 배경 복원 대상으로 허용한다.
 for left,top in [(4,4),(32,64)]:
  for y in range(top,top+28):
   edges=[x for x in range(left,left+28) if source.getpixel((x,96+y))==(0,0,0,255)]
   if len(edges)<2:continue
   for fx,fy in [(0,96),(448,96),(512,96),(640,96),(768,96),(512,272),(640,272),(768,272)]:
    draw.rectangle(((fx+min(edges))*2,(fy+y)*2,(fx+max(edges))*2+1,(fy+y)*2+1),fill=0)
 assert ImageChops.multiply(difference,Image.merge('RGB',(mask,mask,mask))).getbbox() is None,'프레임 또는 대상 밖 픽셀 변경'
 # 모든 값과 스킨의 새 볼은 비어 있지 않고 원본과 다른 픽셀을 갖는다.
 for skin in range(1,9):
  for attack in (True,False):
   for x,y,w,h in regions(skin,attack):
    box=(x*2,y*2,(x+w)*2,(y+h)*2)
    assert high.crop(box).getbbox() and ImageChops.difference(solid(high.crop(box)),solid(nearest.crop(box))).getbbox()
 # 생성 PNG에서 별의 정확한 붉은 내부를 8방향 연결 성분으로 센다.
 star_counts=[]
 for i in range(8):
  tile=high.crop((i*64,0,i*64+45,64))
  points={(x,y) for y in range(64) for x in range(45) if tile.getpixel((x,y))==(169,25,19,255)}
  sizes=[]
  while points:
   pending=[points.pop()];size=0
   while pending:
    x,y=pending.pop();size+=1
    for dx in (-1,0,1):
     for dy in (-1,0,1):
      q=(x+dx,y+dy)
      if q in points:points.remove(q);pending.append(q)
   sizes.append(size)
  star_counts.append(sum(n>=3 for n in sizes))
 assert star_counts==[1,2,3,4,5,6,7,1],star_counts
 for kind in ('battle','cards','status'):
  shots=[Image.open(OUT/(m+'-'+kind+'.png')).convert('RGB') for m in ('original','before','after')]
  if kind=='status':
   face=(24,32,152,160)
   assert ImageChops.difference(shots[0].crop(face),shots[2].crop(face)).getbbox() is None,'얼굴 도트 변경'
  panel=Image.new('RGB',(1280*3,1000),'#eeeeee');d=ImageDraw.Draw(panel)
  for i,(im,label) in enumerate(zip(shots,('ORIGINAL PIXELS','CURRENT NOTO','QA7'))):
   panel.paste(im,(i*1280,40));d.text((i*1280+16,12),label,fill='black')
  panel.save(OUT/('compare-'+kind+'.png'))
  box={'battle':(288,736,1056,936),'cards':(256,736,1024,936),'status':(16,24,240,224)}[kind]
  crops=[im.crop(box) for im in shots]
  scale=2
  w,h=crops[0].size;detail=Image.new('RGB',(w*scale*3,h*scale+40),'#eeeeee');d=ImageDraw.Draw(detail)
  for i,(im,label) in enumerate(zip(crops,('ORIGINAL PIXELS','CURRENT NOTO','QA7'))):
   detail.paste(im.resize((w*scale,h*scale),Image.Resampling.NEAREST),(i*w*scale,40));d.text((i*w*scale+12,12),label,fill='black')
  detail.save(OUT/('compare-'+kind+'-detail.png'))
 report={'mappingRows':len(rows),'combinations':64,'starComponents':star_counts,'oob':0,'sourceOutsideRegionsUnchanged':True,'performance':perf,'wasmMiB':list(map(int,re.findall(r'WASM 메모리 (\d+)MB',log)))}
 (OUT/'verification.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
 print(json.dumps({k:v for k,v in report.items() if k!='wasmMiB'},ensure_ascii=False,indent=2))
if __name__=='__main__':main()
