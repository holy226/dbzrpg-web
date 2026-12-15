# QA5 — 재가져오기 직후 검은 화면 정체 (포트 8826)
REPORT-lane-stability.md: 게임 묶음을 **다시 가져온 직후 첫 실행**에서 100초 이상 검은 화면 정체. 새로고침하면 정상. 사용자는 아이폰에서 게임 데이터를 다시 넣을 수 있고, 이제 자동 이전(display-migration)도 묶음을 새로 쓰므로 같은 경로일 수 있다 — **자동 이전 직후 첫 실행**도 반드시 같이 시험.
1. 재현: (a) 가져오기 → 바로 시작, (b) 이미 있는 상태에서 재가져오기 → 바로 시작, (c) 옛 번들 → 자동 이전 → 바로 시작. 각 3회 이상, 진단 로그(runner 출력·OPFS·WASM 메모리) 수집.
2. 원인 규명: 이전 실행기 인스턴스/OPFS 핸들/Worker/읽기 캐시(opfs-read-cache) 가 옛 파일을 잡고 있는지, active 전환과 실행기 시작 경쟁, 캐시된 Blob 이 바뀐 파일을 가리키는지 등.
3. 수정 + 같은 시나리오 재시험(정체 0회). 원인을 못 찾으면 최소한 "가져오기/이전 직후에는 페이지를 자동 새로고침한 뒤 시작" 같은 안전한 우회를 넣고 그렇다고 보고.
4. 보고서 REPORT-qa5.md, 시험 통과, 커밋은 지휘자.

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
