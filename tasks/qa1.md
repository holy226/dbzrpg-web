# QA1 — 사용자 아이폰 실기 피드백 3건 (integrate2 끝난 뒤 같은 폴더에서)
1. **가상 패드 민감도**: 방향키를 한 번 눌렀는데 메뉴 커서가 두 칸씩 이동하는 경우가 있다. 원인 찾기(터치 pointerdown 중복·pointer 재진입, 누름 시간이 키 반복 지연을 넘김, RetroArch 입력 폴링과 프레임 타이밍 등) → 한 번 탭=한 칸이 확실하게. 길게 누르면 반복은 유지하되 반복 시작 지연을 게임 기본과 맞게. `app/src/controls.ts`. 자동 시험(짧은 탭 n회 → 커서 n칸) 필수.
2. **화자와 대사가 붙음**: 대사에서 화자 이름과 대사 사이에 공백 없이 붙어 나오는 경우가 있다(예: `손오공「...` 또는 `손오공 ...` 이 아니라 `손오공대사`). 메시지 표시 스크립트(화자 표시 처리, `local/ko-x/scripts`)와 한국어 패치 텍스트 형식을 조사해 실제 붙는 경우를 재현하고 웹 패치로 화자 뒤 적절한 간격(또는 원래 의도된 구분)을 넣어라. Noto 로 바뀌면서 폭 계산이 달라져 생긴 것인지도 확인.
3. **문장 첫 글자 잘림**: 대사/창에서 문장 첫 글자가 잘리는 경우가 있다(왼쪽 여백 또는 위쪽). 재현 캡처 후 원인(Noto 글리프 좌측 베어링·draw_text x 좌표·rect 폭·hires 경계) 찾아 웹 패치 수정.
각 항목 전/후 캡처(390×844 DPR3) `local/feedback/qa1/`, 보고서 REPORT-qa1.md. 시험 통과 유지. 커밋은 지휘자.

## 공통 환경 (병렬 4레인 — 반드시 지킬 것)
- 너는 단일 레인이다. **이 작업 폴더(git worktree) 안만 수정**. 다른 폴더는 읽기만.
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
