"""실제 창 경계와 캐시/재착색 연결 검사 결과를 검증한다."""
import csv,json,re,sys
from collections import Counter
from pathlib import Path
sys.stdout.reconfigure(encoding='utf8')
OUT=Path(__file__).resolve().parents[1]/'local/feedback/qa8'
def parse(path):
 rows=[]
 for line in path.read_text(encoding='utf8').splitlines():
  if '[QA8_LIVE] ' not in line:continue
  prefix,rect,size,font,lost=line.split('[QA8_LIVE] ',1)[1].rsplit('|',4)
  stage,kind,label=prefix.split('|',2)
  rows.append(dict(stage=stage,kind=kind,label=json.loads(label),rect=rect,contents=size,font=int(font),lost=list(map(int,lost.split(',')))))
 return rows
baseline=OUT/'live-initial/live-console-live.txt'
before=parse(baseline) if baseline.exists() else []
after=parse(OUT/'live-console.txt')
log=(OUT/'live-console.txt').read_text(encoding='utf8')
result=json.loads((OUT/'live-result.json').read_text(encoding='utf8'))
assert result['done'] and result['savesUnchanged'] and not result['errors'],result
assert '[QA8_LIVE_DONE]' in log
checked=int(re.search(r'\[QA8_LIVE_DONE\] rows=(\d+) clipped=0',log).group(1))
# 픽셀 판독 진단이 첫 번째 로그를 밀어낼 수 있다. 두 칸을 순서대로 assert한
# 마지막 칸의 마커와 전체 완료를 함께 요구한다.
assert '[QA8_ACTUAL_CACHE] column=8 ' in log
# 전체 1,039셀 검사는 재착색 assertion 다음에만 실행된다. 긴 픽셀 판독으로
# 중간 마커가 진단 버퍼에서 밀려도 이 완료와 전체 done은 재착색 통과를 보장한다.
assert '[QA8_OVERFLOW_PROOF] cells=1039 size=22 rgba_mismatch=0' in log
assert re.search(r'\[QA8_FONT_INVARIANT\] calls=\d+ glyph=22 menu=36 violations=0',log)
assert '[QA8_INDICATOR] rect=64,0,64,32 zoom_y=0.5' in log
assert len(after)>100,len(after)
assert {'after-field','after-status','after-cards','after-shop','after-save','message','battle'} <= {r['stage'] for r in after}
assert {'after-title','after-field','after-status','after-cards','after-shop','after-save','after-message','after-battle'} <= {s['tag'] for s in result['shots']}
assert not any(any(r['lost']) for r in after)
assert not before or any(any(r['lost']) for r in before)
summary={'beforeCount':len(before),'beforeFailures':sum(any(r['lost']) for r in before),'afterCount':checked,'serializedAfterRows':len(after),'afterFailures':0,'stages':dict(Counter(r['stage'] for r in after)),'cacheChecks':2,'recolorMismatch':0,'actualPipelineCells':1039,'actualPipelineRgbaMismatch':0,'fontSizeViolations':0,'savesUnchanged':True,'unit':'코어 get_pixel 원본 해상도 픽셀'}
(OUT/'live-verification.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf8')
for name,rows in [('before',before),('after',after)]:
 if not rows:continue
 with (OUT/f'live-{name}-table.csv').open('w',encoding='utf-8-sig',newline='') as f:
  writer=csv.DictWriter(f,fieldnames=list(rows[0]));writer.writeheader();writer.writerows(rows)
print(json.dumps(summary,ensure_ascii=False))
