# 레인 4 — 화면 크기·배치 (포트 8804)
아이폰 피드백: "화면이 너무 작다". phase4/5/6 에서 플레이 전용 배치와 FlipPad 모양 가상 패드(app/src/controls.ts, app/src/flippad.css, style.css)를 만들었다. phase5 보고에 가로모드에서 십자키가 게임 화면 가장자리를 살짝 덮는 문제가 남아 있다.
1. 아이폰 크기들(세로 390×844, 430×932, 375×667 / 가로 반대) 에서 현재 게임 화면 크기·패드 겹침을 측정한 스크린샷.
2. 세로: 게임 화면을 화면 폭 꽉 채우기(좌우 여백 최소), 패드는 아래 남는 공간에 맞게 크기 자동 조절. 상단 흐림 영역(안전 영역 + 44px) 규칙은 유지.
3. 가로: 게임 화면을 높이 꽉 채우고 패드는 양옆에, 게임 화면과 겹치지 않게. 공간이 모자라면 패드 반투명 겹침 허용하되 글자 영역 가리지 않게.
4. 실물 패드 연결 시 가상 패드 숨기고 최대 크기 — 기존 동작 유지 확인.
5. 레이아웃 자동 시험 추가(겹침 0, 게임 화면 크기 하한). 보고서: `REPORT-lane-layout.md` + 전후 스크린샷(local/feedback/).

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
