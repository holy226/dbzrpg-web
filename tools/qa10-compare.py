"""QA10 전후 화면의 픽셀 차이를 기록하고 비연출 화면이 동일한지 검사한다."""
from pathlib import Path
from PIL import Image,ImageChops
import json
root=Path('local/feedback/qa10');a=root/'before-final';b=root/'after-final';result={}
for tag in ['after-status','after-cards','after-shop','after-battle','after-anime-real1','after-anime-real2','after-anime-real3']:
 if not (a/(tag+'.png')).exists() or not (b/(tag+'.png')).exists():continue
 x=Image.open(a/(tag+'.png')).convert('RGB');y=Image.open(b/(tag+'.png')).convert('RGB');diff=ImageChops.difference(x,y)
 count=sum(p!=(0,0,0) for p in diff.getdata());result[tag]={'changedPixels':count,'bbox':diff.getbbox()}
 if tag in ['after-status','after-cards','after-shop','after-battle']:assert count==0,(tag,count)
 if tag.startswith('after-anime'):
  x.crop((250,730,1030,950)).save(root/(tag+'-before-zoom.png'))
  y.crop((250,730,1030,950)).save(root/(tag+'-after-zoom.png'))
(root/'comparison.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8');print(json.dumps(result,ensure_ascii=False,indent=2))
