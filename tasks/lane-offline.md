# 레인 8 — 오프라인·자동 이전 견고성 (포트 8813)
phase8 보고: 실제 서비스워커로 네트워크 끈 뒤 새로고침 시험이 시간 초과로 **미통과**. 아이폰 홈 화면 앱은 오프라인/불안정 네트워크에서 자주 열린다.
1. 실제 SW 를 쓰는 오프라인 재실행 시험(설치→네트워크 차단→재실행→게임 시작)을 통과시켜라. 실패 원인 찾고 수정.
2. 자동 이전 전 저장 공간 확인(`navigator.storage.estimate`) — 부족하면 이전하지 말고 기존 번들로 실행 + 안내. `navigator.storage.persist()` 요청 여부 확인.
3. 이전 도중 앱이 강제 종료(페이지 닫힘)되는 경우: 다음 실행에 반쪽 파일 정리 후 재시도/기존 번들 유지. 자동 시험.
4. 새 판 확인(새로고침) 기능이 오프라인일 때 "서버에 닿지 않습니다" 로 정상 처리되는지.
5. 보고서 REPORT-lane-offline.md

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
