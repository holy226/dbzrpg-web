# QA4 — 패치 누적 후 장시간 안정성 + 잔여 다듬기 (포트 8825)
패치가 많이 쌓였다(text_shadow, screen_layout, image_text, kanji_text, text_refinements, message_spacing, performance, data_cache). 아이폰에서 튕기면 끝이다.
1. **장시간 안정성(최우선)**: `tools/stability-harness.mjs`(레인3, REPORT-lane-stability.md) 를 현재 고화질 번들로 돌려 25분 이상 — 필드 이동·대화·메뉴 열고 닫기·실제 전투 여러 번·스카우터·카드 화면·저장/불러오기 반복. WASM 메모리 추이(증가 추세면 누수 의심 → 원인 패치 찾기: 캐시 Bitmap 미해제 등), 오류·멈춤 0 확인. Hires 에서 Bitmap 생성/해제 많은 장면을 집중.
2. 누수·오류 발견 시 원인 수정 후 재측정(전후 메모리 그래프/표).
3. 여유 있으면: 스카우터 HP 숫자 사이 16px 간격 다듬기, `Ｌ Ｖ`·`Ｈ Ｐ`·`Ｋ Ｉ` 처럼 전각 영문 라벨이 Noto 에서 벌어져 보이는 곳을 자연스럽게(칸 위치 유지).
4. 보고서 REPORT-qa4.md(메모리 표 포함). 시험 통과. 커밋은 지휘자.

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
