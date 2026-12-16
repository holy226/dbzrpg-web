"""QA10 실제 코어 로그·캡처·세이브의 숫자 배경 보존 회귀 검사."""
import json,re,sys
from pathlib import Path
p=Path(sys.argv[1]);s=(p/'console-live.txt').read_text(encoding='utf8')
rows=re.findall(r'\[QA7_CLEAR\] \[(\d+), (\d+), (\d+), (\d+)\] before=\[([^]]+)\] after=\[([^]]+)\]',s)
assert rows,'숫자 삭제 계측 없음'
assert any(int(r[0])<300 for r in rows) and any(int(r[0])>400 for r in rows),'아군·적 양쪽 계측 필요'
broken='--expect-broken' in sys.argv
for r in rows:
 if broken:assert float(r[5].split(',')[-1])==0, '대조군 투명화 검출 실패'
 else:assert r[4]==r[5] and float(r[5].split(',')[-1])==255, '숫자 배경색·알파 손실: '+str(r)
result=json.loads((p/'result.json').read_text(encoding='utf8'))
assert result['done'] and not result['errors'] and result['savesUnchanged'],result
assert len(result['shots'])==7,'필수 7장 캡처 필요'
assert '[QA7_SELFTEST] plain-clear-stays-transparent PASS' in s
assert '[QA7_SELFTEST] exception-restores-scope PASS' in s
assert '[QA7_SELFTEST] digits-keep-background-and-reset-scope '+('FAIL' if broken else 'PASS') in s
print('PASS: '+('대조군 투명화 검출' if broken else '아군·적 숫자 배경색·알파 보존')+', 검사 '+str(len(rows))+'건, 캡처 7장, 세이브 보존')
