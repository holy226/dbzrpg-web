# 레인 3 — 안정성·장시간 플레이 (포트 8803)
phase3 반복 시험에서 원인 모를 "memory access out of bounds" 가 한 번 나왔다(`D:/격신프리저2/rpg-web/REPORT-phase3.md` 참고). 아이폰은 메모리 한도가 낮아 튕김 위험이 크다.
1. 자동 장시간 플레이 하네스: 필드 이동·대화·메뉴·전투(가능하면 실제 전투 진입) 를 20분 이상 반복, 메모리 추이·오류·멈춤 기록.
2. out of bounds 재현 시도(재가져오기, 저장/불러오기, 백그라운드 전환 흉내 visibilitychange, 오디오 정지/재개 반복). 재현되면 원인 분석·수정. 안 되면 재현 시도 기록.
3. 저장 안전성: 저장 후 새로고침/재실행 시 세이브 유지 확인 시험.
4. 보고서: `REPORT-lane-stability.md`.

## 공통 환경 (병렬 레인 — 반드시 지킬 것)
- 너는 4개 병렬 레인 중 하나다. **이 작업 폴더(git worktree) 안만 수정**한다. 다른 폴더(`D:/격신프리저2/rpg-web`, 다른 lane 폴더)는 읽기만.
- 게임 번들(읽기 전용, 복사해서 이 폴더 `local/` 에 둬도 됨): `D:/격신프리저2/rpg-web/local/runner/aeth/aetherion.mkxpz`
  추출 스크립트: `D:/격신프리저2/rpg-web/local/ko-x/scripts`. 이전 보고서/스크린샷: `D:/격신프리저2/rpg-web/local/feedback`.
- `app/node_modules` 는 본 저장소로 연결(junction)돼 있다. npm install 금지.
- 시험 서버: `npm run build` (app/) 후 `PORT=<내 포트> python tools/serve-phase2.py` 를 백그라운드로 → `http://127.0.0.1:<내 포트>/dbzrpg/`. 다른 레인 포트 쓰지 말 것.
- 시험 크롬: CDP `HARNESS_CDP_URL=http://127.0.0.1:9222` 공유(새 context 만들어 쓰고 끝나면 닫기, 다른 탭 건드리지 말 것). 50MB 넘는 번들 업로드는 CDP로 안 되므로 `tools/mem-probe.mjs` 처럼 chrome.exe 를 직접 launch(`C:/Program Files/Google/Chrome/Application/chrome.exe`, user-data-dir 은 이 폴더 local/ 아래 새로)해서 `#bundle` 파일 입력으로 가져온다.
- 게임 자산·비번·폰트 바이너리 커밋 금지(`local/`). Game.exe/DLL 실행 금지. push/배포 금지.
- 시험: `cd app && npm test && npm run build` 통과 유지. 변경한 동작은 자동 시험을 추가.
- 완료 시 이 폴더 브랜치에 커밋(`Co-Authored-By: Codex <noreply@openai.com>`)하고 보고서를 한국어로. 검증한 것만 주장, 못 한 것은 못 했다고.
- 중간에 묻지 말고 스스로 판단해서 끝까지.
