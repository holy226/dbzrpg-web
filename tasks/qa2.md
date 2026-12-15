# QA2 — 한자 그림(유파 한자 등)을 폰트로 다시 그리기 (QA1 끝난 뒤, 포트 8823)
사용자 요청 "한자 이미지도 고해상도로". 레인10(브랜치 lane/hires-images, 미병합) 조사 결과:
- 유파 한자는 `カード関係` 시트의 `(32*i,64,32,32)` 영역(火·亀·神·界·魔 …), `139_Field_Main.rb#cardupdate`, 상태 화면의 `[神]` 등.
- Scale2x 는 거의 차이 없음 → **폰트 재작성**이 확실히 깨끗(비교: `D:/격신프리저2/rpg-web-l10/local/feedback/lane-hires-images/compare-kanji.png`).
- 레인10의 native hires/일반 Bitmap 복사 방식은 GC 뒤 `memory access out of bounds` 를 냈다 → 그 방식은 쓰지 말 것.
할 일:
1. 한자 그림 목록(시트·영역·문자)을 확정(`git show lane/hires-images:REPORT-lane-hires-images.md` 와 스크립트 참고). 원래 그림 색(검정/흰 테두리 등)도 기록.
2. 기존 `patches/image_text.rb` 방식(그림 글자를 Noto draw_text 로)처럼 해당 영역 blt 를 가로채 같은 위치·크기에 한자를 Noto 로 그린다. 필요한 한자가 Noto 서브셋(`app/public/fonts/NotoSansKR-Regular.ttf`)에 없으면 서브셋 빌드(`REPORT-phase8.md` 의 폰트 절 / 관련 도구)에 추가해 다시 만든다(OFL, local/fonts-dl 의 원본 사용).
3. 필드 카드 영역·상태 화면 전/후 캡처 + 확대 크롭 `local/feedback/qa2/`. GC·dispose 반복에서도 오류 없는지 확인.
4. DISPLAY_PROFILE 한 단계 올림. 시험 통과. 보고서 REPORT-qa2.md. 커밋은 지휘자.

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
