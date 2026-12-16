"""잘리지 않던 문자 셀의 여백 포함 래스터가 QA8 이전과 같은지 검사한다."""
import json,sys
from pathlib import Path
from PIL import Image,ImageChops
sys.stdout.reconfigure(encoding='utf8')
OUT=Path(__file__).resolve().parents[1]/'local/feedback/qa8'
before=json.loads((OUT/'before-audit.json').read_text(encoding='utf8'))
after=json.loads((OUT/'after-audit.json').read_text(encoding='utf8'))
lookup={(r['path'],r['label']):r for r in after['rows']}
images={}
def tile(mode,row):
 key=(mode,row['page'])
 if key not in images:images[key]=Image.open(OUT/f'{mode}-audit-{row["page"]}.png').convert('RGB')
 i=row['index'];x=i%4*320;y=i//4*96
 return images[key].crop((x,y,x+320,y+96))
checked=0;changed=[]
for row in before['rows']:
 if row['cell']!='16x16' or any(row[s] for s in ['top','bottom','left','right']):continue
 checked+=1
 other=lookup[(row['path'],row['label'])]
 if ImageChops.difference(tile('before',row),tile('after',other)).getbbox():
  changed.append({'path':row['path'],'label':row['label']})
assert checked==961,checked
result={'checked':checked,'changed':len(changed),'failures':changed}
(OUT/'preservation.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
print(f'잘림 없던 {checked}셀 검사: 픽셀 변경 {len(changed)}셀')
raise SystemExit(1 if changed else 0)
