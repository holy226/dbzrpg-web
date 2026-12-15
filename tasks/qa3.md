# QA3 — 남은 거친 글자·간격·첫 글자 잘림 사냥 (포트 8824)
1. **남은 도트 글자 찾기**: 세이브 불러와 전투(데미지 숫자·HP/KI 표시·명령창·결과창), 스카우터(X 길게), 카드 화면, 상점, 상태·필살기, 대화(얼굴 그림 있는 대사·선택지) 등을 고화질로 캡처해 아직 그림/도트로 남은 글자를 목록화(`patches/image_text.rb`, `kanji_text.rb` 가 안 덮는 경로). 중요도 높은 것부터 Noto 로 다시 그리기.
2. **숫자 간격**: 상태 화면 등에서 그림 숫자를 Noto 로 바꾼 뒤 `8 0`, `2 5` 처럼 자간이 넓게 보인다(원래 8px 고정 칸). 칸 위치는 지키되 숫자가 자연스럽게 붙어 보이도록(칸 안 정렬/폭 맞춤) 개선. 오른쪽 정렬 숫자 열이 어긋나지 않게.
3. **한자 굵기**: `kanji_text.rb` 의 한자가 원본(굵은 도트)보다 가늘다. Bold 흉내(1px 겹쳐 그리기, hires 기준) 또는 font.bold 로 원본 무게감에 맞추기.
4. **첫 글자 잘림**: 사용자가 "문장 첫 글자가 잘리는 경우" 를 보고(QA1 에서 재현 실패). 1번 순회 중 모든 창의 첫 글자 왼쪽/위쪽 잘림을 자동 판정(글자 픽셀이 창 내용 rect 경계에 닿는지)으로 찾아라. 특히 얼굴 그림 옆 대사, 선택지, 이름 창, 스크롤 메시지, 전투 메시지.
5. **로그 소음**: `[WP_FRAME]` 같은 성능 로그가 2초마다 실행기 로그로 나와 진단 기록(최근 400줄)을 밀어낸다 — 진단 화면을 열었을 때만 기록하거나 로그 대신 내부 값으로.
전/후 캡처 `local/feedback/qa3/`, 보고서 REPORT-qa3.md, 시험 통과. 커밋은 지휘자.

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
