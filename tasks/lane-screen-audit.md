# 레인 7 — 전 화면 점검 (포트 8812)
Noto Sans 는 Galmuri 보다 글자 폭이 달라 창 밖 넘침·잘림·줄 겹침이 생길 수 있다. 실제 게임 화면을 최대한 많이 돌며 점검한다.
1. 기존 세이브(`D:/격신프리저2/rpg-web/local/feedback/phase2-final/saves.zip` 의 Save1, 복사본만 사용)를 불러와 메뉴 전체(상태·스킬·아이템·카드·장비·옵션·저장), 상점, 전투(명령 선택·스킬 목록·결과창), 스카우터, 대화창 등 가능한 많은 화면을 자동 순회 캡처.
2. 각 캡처에서 글자 넘침/잘림/겹침 자동 판정(창 영역 밖 글자 픽셀 등) + 눈으로 확인. 문제 목록 표.
3. 문제는 웹 패치로 수정(예: 특정 창 폰트 크기 조정, 자간). 게임 로직 변경 금지.
4. 결과 캡처 모음 `local/feedback/lane-screen-audit/` 와 보고서 REPORT-lane-screen-audit.md.

## 공통 환경 (병렬 4레인 — 반드시 지킬 것)
- 너는 4개 병렬 레인 중 하나다. **이 작업 폴더(git worktree) 안만 수정**. 다른 폴더는 읽기만.
- 현재 앱 상태: phase8 적용됨(REPORT-phase8.md) — Hires 2배 + Noto Sans KR 서브셋, 그림자 끔, 기존 번들 자동 이전(`app/src/display-migration.ts`, `display-profile.ts`의 `DISPLAY_PROFILE`).
- 루비 웹 패치를 추가하면 `patches/` 에 **새 파일**로 만들고 preload 목록(`display-profile.ts` 의 preloadScript 구성)에 등록. `DISPLAY_PROFILE` 값은 올리지 말 것(통합 때 지휘자가 올림) — 대신 보고서에 "번들 이전 필요"를 적어라.
- 게임 번들(읽기 전용): `D:/격신프리저2/rpg-web/local/runner/aeth/aetherion.mkxpz` (옛 Galmuri 번들 — 앱이 열면 자동 이전됨). 게임 스크립트: `D:/격신프리저2/rpg-web/local/ko-x/scripts`. 이전 캡처·하네스 예: `D:/격신프리저2/rpg-web/local/feedback/phase8`, `tools/`.
- `app/node_modules` 는 junction. npm install 금지.
- 시험 서버: `cd app && npm run build` 후 `PORT=<내 포트> python tools/serve-phase2.py` (백그라운드) → `http://127.0.0.1:<내 포트>/dbzrpg/`.
- 시험 크롬: CDP `HARNESS_CDP_URL=http://127.0.0.1:9222` 공유(소리 꺼진 상태). 새 context 만들고 끝나면 닫기. 직접 chrome 실행은 EPERM 일 수 있음.
- 시험 크롬 소리 끔 유지. 게임 자산·비번 커밋 금지(`local/`). Game.exe 실행·push·배포 금지.
- `cd app && npm test && npm run build` 통과 유지, 변경 동작엔 자동 시험 추가.
- git 커밋은 권한 문제로 실패할 수 있다 — 실패하면 그대로 두면 지휘자가 커밋.
- 보고서는 한국어, 검증한 것만. 중간에 묻지 말고 끝까지. 빨리.
