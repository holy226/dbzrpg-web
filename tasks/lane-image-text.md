# 레인 6 — 이미지 글자도 매끈하게 (포트 8811)
타이틀 메뉴(게임스타트/컨티뉴/옵션/게임종료) 등은 폰트가 아니라 16×16 이미지 글리프를 `blt` 하는 `output_mozi`(local/ko-x/scripts/009_Share.rb:842, 사용 스크립트 19개) 경로라 고해상도에서도 거칠다(phase7 보고서 '타이틀 이미지 글자').
1. `output_mozi` 와 비슷한 이미지 글자 경로를 모두 찾아 어떤 화면에서 쓰이는지 목록화.
2. 웹 패치로 그 경로를 Noto `draw_text` 로 그리게 바꾼다(같은 위치·크기·색, 외곽선/색 효과가 있으면 비슷하게). 원래 이미지 글리프의 문자 매핑(어떤 문자를 그리는지)을 정확히 따라가야 함. 고화질/기본 모두.
3. 타이틀 메뉴와 그 경로를 쓰는 다른 화면 2개 이상을 전/후 캡처(390×844 DPR3), 글자 확대 크롭.
4. 보고서 REPORT-lane-image-text.md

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
