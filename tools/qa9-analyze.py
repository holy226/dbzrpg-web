"""QA9 복사 로그를 표와 화면별 집계로 변환한다. 문자열은 local에만 저장한다."""
import csv,json,re,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
out=root/'local/feedback/qa9'
run=sys.argv[1] if len(sys.argv)>1 else 'audit-before'
text=(out/(run+'-console.txt')).read_text(encoding='utf8')
rows=[];seen=set()
for line in text.splitlines():
    if '[QA9_COPY] ' not in line: continue
    value=line.split('[QA9_COPY] ',1)[1]
    if value in seen: continue
    seen.add(value)
    stage,kind,label,rect,source,dest,path=value.split('|',6)
    rows.append(dict(screen=stage,kind=kind,text=json.loads(label),rect=rect,source=source,destination=dest,path=path))
with (out/(run+'-copies.csv')).open('w',encoding='utf-8-sig',newline='') as f:
    writer=csv.DictWriter(f,fieldnames=['screen','kind','text','path','rect','source','destination']);writer.writeheader();writer.writerows(rows)
loss=lambda row:any(float(n)>0 for v in [row['source'],row['destination']] for n in v.split(','))
summary={stage:dict(rows=sum(r['screen']==stage for r in rows),clipped=sum(r['screen']==stage and loss(r) and not r['kind'].startswith('legacy:') for r in rows),compensated=sum(r['screen']==stage and loss(r) and r['kind'].startswith('legacy:') for r in rows)) for stage in sorted({r['screen'] for r in rows})}
summary['untrackedCopies']=[r for r in rows if r['kind'].startswith('UNTRACKED:')]
summary['uncovered']=[line.split('[QA9_UNCOVERED] ',1)[1] for line in text.splitlines() if '[QA9_UNCOVERED] ' in line]
(out/(run+'-summary.json')).write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf8')
(out/(run+'-losses.json')).write_text(json.dumps([r for r in rows if loss(r)],ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps(summary,ensure_ascii=False,indent=2))
