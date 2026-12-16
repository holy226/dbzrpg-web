"""전후 실제 코어 캡처와 전수 검사 표를 local에 작성한다."""
import csv,json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'local/feedback/qa8'
font=ImageFont.truetype(str(ROOT/'app/public/fonts/NotoSansKR-Regular.ttf'),20)
small=ImageFont.truetype(str(ROOT/'app/public/fonts/NotoSansKR-Regular.ttf'),14)
def compare(name,box=None):
    images=[]
    for mode in ['before','after']:
        im=Image.open(OUT/f'{mode}-{name}.png').convert('RGB')
        if box:im=im.crop(tuple(v*2 for v in box)).resize(((box[2]-box[0])*4,(box[3]-box[1])*4))
        else:im=im.resize((640,480))
        images.append(im)
    w,h=images[0].size
    canvas=Image.new('RGB',(w*2+24,h+42),'white');d=ImageDraw.Draw(canvas)
    for i,label in enumerate(['수정 전','수정 후']):
        x=i*(w+24);d.text((x+6,4),label,font=font,fill='black');canvas.paste(images[i],(x,42))
    canvas.save(OUT/f'compare-{name}.png')
compare('battle',(16,348,144,466))
for name in ['field','status','cards','shop','save','message']:compare(name)
before=json.loads((OUT/'before-audit.json').read_text(encoding='utf8'))
after=json.loads((OUT/'after-audit.json').read_text(encoding='utf8'))
def key(r):return (r['path'],r['label'],r['cell'])
lookup={key(r):r for r in after['rows']}
fields=['path','label','cell','before_top','before_bottom','before_left','before_right','after_top','after_bottom','after_left','after_right']
with (OUT/'surface-table.csv').open('w',encoding='utf-8-sig',newline='') as f:
    writer=csv.DictWriter(f,fields);writer.writeheader()
    for b in before['rows']:
        a=lookup[key(b)];row={k:b[k] for k in ['path','label','cell']}
        for tag,r in [('before',b),('after',a)]:
            for side in ['top','bottom','left','right']:row[tag+'_'+side]=r[side]
        writer.writerow(row)
fail=before['failures'];panel=Image.new('RGB',(1280,((len(fail)+3)//4)*128),'white');d=ImageDraw.Draw(panel)
for n,b in enumerate(fail):
    x=n%4*320;y=n//4*128
    d.text((x+4,y+2),b['path']+' '+b['label'],font=small,fill='black')
    for j,(tag,r) in enumerate([('before',b),('after',lookup[key(b)])]):
        im=Image.open(OUT/f"{tag}-audit-{r['page']}.png")
        i=r['index'];w,h=map(int,r['cell'].split('x'))
        # 실제 래스터에서 표시될 셀 영역만 잘라 같은 배율로 비교한다.
        px=i%4*320+16;py=i//4*96+16
        if r['path']=='battle-command:escape':h=25
        if r['path']=='battle-fight-sprite' and tag=='before':px+=4;py+=18;h=16
        tile=im.crop((px,py,px+w*2,py+h*2));tile.thumbnail((148,76),Image.Resampling.NEAREST)
        panel.paste(tile,(x+j*160+4,y+38));d.text((x+j*160+4,y+20),'전' if j==0 else '후',font=small,fill='black')
panel.save(OUT/'compare-atlas.png')
summary={'beforeCount':before['count'],'afterCount':after['count'],'beforeFailures':len(fail),'afterFailures':len(after['failures']),'unit':'1280x960 물리 픽셀; 위/아래/좌/우는 중복 집계 가능'}
(OUT/'comparison.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps(summary,ensure_ascii=True))

# 같은 화면 좌표를 같은 정수 배율로 확대해 글자 크기 복원을 비교한다.
samples=[
 ('status','충격파 · 에네르기파',(8,294,146,348)),
 ('status','NO · LV · HP · KI',(300,12,626,39)),
 ('status','손오공',(322,44,386,70)),
 ('shop','여기는 카드 가게다…',(126,18,360,92)),
 ('shop','크레딧',(546,20,608,43)),
 ('shop','구매',(48,132,92,157)),
 ('battle','도망 · 36px 유지',(48,424,120,457))]
width=max((b[2]-b[0])*4 for _,_,b in samples)
height=48+sum((b[3]-b[1])*4+42 for _,_,b in samples)
panel=Image.new('RGB',(width*2+24,height),'white');d=ImageDraw.Draw(panel)
d.text((6,4),'QA8 이전 · 원래 크기',font=font,fill='black')
d.text((width+30,4),'최종 수정 · 같은 크기',font=font,fill='black')
top=48
for scene,label,box in samples:
 d.text((6,top),label,font=font,fill='black')
 for i,mode in enumerate(['before','after']):
  im=Image.open(OUT/f'{mode}-{scene}.png').convert('RGB')
  region=(box[0]-10,box[1],box[2]-10,box[3]) if label=='구매' and mode=='after' else box
  crop=im.crop(tuple(v*2 for v in region))
  crop=crop.resize((crop.width*2,crop.height*2),Image.Resampling.NEAREST)
  panel.paste(crop,(i*(width+24),top+34))
 top+=(box[3]-box[1])*4+42
panel.save(OUT/'text-size-check.png')
