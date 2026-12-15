# 레인 9 — 성능 (포트 8814)
고화질(Hires 2배)은 PC 소프트웨어 GPU 에서 대사 30fps, 전투 선택 15fps 였다(REPORT-phase7.md). 아이폰에서 느리면 안 된다.
1. 진단(일시정지 → 진단) 에 FPS·프레임 시간 표시 추가(가볍게). 
2. 고화질에서 비용이 큰 곳을 계측(어떤 비트맵 연산·draw_text·blt 가 배율 때문에 무거운지). 웹 패치/설정으로 줄일 수 있는 것 적용(예: 불필요한 고해상도 텍스처, atlasScalingFactor 조정 등 화질 유지 범위).
3. 자동 화질 낮춤: 실행 중 FPS 가 일정 시간 크게 낮으면 "글자 화질을 기본으로 낮출까요?" 안내(자동 변경 아님, 다음 실행부터).
4. 로딩: `D:/격신프리저2/rpg-web-lane2` 의 미커밋 2차 작업(load_data 메모이즈, 저장 복원 1619→1501ms)을 검토해 안전하면 이 레인에 가져와 적용.
5. 전후 수치표와 보고서 REPORT-lane-perf.md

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
