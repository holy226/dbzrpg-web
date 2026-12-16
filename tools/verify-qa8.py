"""실제 코어의 여백 래스터 PNG에서 셀 밖 픽셀을 세어 회귀를 검출한다."""
import argparse,csv,json,sys
from pathlib import Path
from collections import Counter
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
sys.stdout.reconfigure(encoding='utf8')
OUT=ROOT/'local/feedback/qa8'
p=argparse.ArgumentParser();p.add_argument('--mode',choices=['before','after'],required=True);args=p.parse_args()
log=(OUT/(args.mode+'-console.txt')).read_text(encoding='utf8')
rows=[];seen=set();images={}
for line in log.splitlines():
 if '[QA8_ROW] ' not in line:continue
 value=line.split('[QA8_ROW] ',1)[1]
 head,w,h,top,bottom=value.rsplit('|',4)
 mode,page,i,path,label=head.split('|',4)
 if mode!=args.mode:continue
 key=(page,i)
 if key in seen:continue
 seen.add(key);page=int(page);i=int(i);w=int(w);h=int(h);top=int(top);bottom=int(bottom)
 label=json.loads(label)
 if page not in images:
  images[page]=Image.open(OUT/f'{mode}-audit-{page}.png').convert('RGB')
 im=images[page]
 assert im.size==(1280,960),im.size
 x=(i%4)*320;y=(i//4)*96
 tile=im.crop((x,y,x+320,y+96))
 ink=[(k%320,k//320) for k,c in enumerate(tile.get_flattened_data()) if max(c)<255]
 left=16;right=(8+w)*2;up=(8+top)*2;down=(8+bottom)*2
 if mode=='before' and path=='battle-fight-sprite':left+=4
 if mode=='after' and w==16 and h==16:
  left-=8;right+=8
 lost=[sum(py<up for px,py in ink),sum(py>=down for px,py in ink),sum(px<left for px,py in ink),sum(px>=right for px,py in ink)]
 edge=sum(px in (left,right-1) or py in (up,down-1) for px,py in ink)
 rows.append(dict(path=path,label=label,cell=f'{w}x{h}',top=lost[0],bottom=lost[1],left=lost[2],right=lost[3],touch=edge,ink=len(ink),page=page,index=i))
assert len(rows)==1507, len(rows)
counts=Counter(r['path'].split(':')[0] for r in rows)
for name,count in {'数字英語':303,'文字_Z3':128,'文字_特殊':8,'文字_enemy':88,'文字_skill':140,'文字_item':165,'文字_etc':161,'文字_Z1_スタッフロール':46,'menu':28,'small-digit':20,'window-corpus':354,'message-first':12}.items():
 assert counts[name]==count,(name,counts[name],count)
assert any(r['path']=='battle-command:escape' for r in rows)
assert any(r['path']=='message-first' and r['label']=='망' for r in rows)
failures=[r for r in rows if sum(r[k] for k in ['top','bottom','left','right'])]
(OUT/(args.mode+'-audit.json')).write_text(json.dumps(dict(rows=rows,failures=failures,count=len(rows)),ensure_ascii=False,indent=2),encoding='utf8')
with (OUT/(args.mode+'-audit.csv')).open('w',encoding='utf-8-sig',newline='') as f:
 writer=csv.DictWriter(f,fieldnames=list(rows[0]));writer.writeheader();writer.writerows(rows)
print(f'{args.mode}: {len(rows)}개 검사, 경계 밖 잉크 {len(failures)}개')
for r in failures[:35]:print(r['path'],repr(r['label']),[r[k] for k in ['top','bottom','left','right']])
raise SystemExit(1 if failures else 0)
