# 통합 2 — 레인 7·6 변경을 이 브랜치에 이식 (포트 8820)
이 작업 폴더(브랜치 integrate2)에는 main + lane/offline(레인8) + lane/perf(레인9) 가 이미 병합돼 있다.
남은 두 브랜치는 같은 파일(패치 등록 방식)을 서로 다르게 고쳐 git 충돌이 난다. **git merge 는 하지 말고(커밋 권한 없음)**, 아래 diff 를 읽어 기능을 손으로 이식해라:
- `git diff main...lane/screen-audit` (레인7: patches/screen_layout.rb, 아이템 창 잘림 수정, 화면 점검 도구)
- `git diff main...lane/image-text` (레인6: patches/image_text.rb, 이미지 글자를 Noto 로 다시 그림)
요구:
1. 패치 등록은 현재 HEAD 의 `webPatches(...)` 방식 하나로 통일하고 performance/data_cache/text_shadow/screen_layout/image_text 를 모두 등록. 순서 의존성 확인(image_text 와 screen_layout 이 같은 창을 건드리는지).
2. `DISPLAY_PROFILE` 를 한 단계 올려(기존 사용자 자동 이전이 새 패치들을 받게) 관련 시험 갱신. `tools/phase1_build.py`·`tools/test_phase1.py` 도 일치.
3. 두 브랜치의 도구·보고서·시험 파일도 가져온다(`git show lane/x:path`).
4. `cd app && npm test && npm run build`, `python -m pytest -q tools/test_phase1.py tools/test_phase1_font.py` 통과.
5. 실제 게임 확인: 옛 번들(`D:/격신프리저2/rpg-web/local/runner/aeth/aetherion.mkxpz`)로 자동 이전 → 타이틀(이미지 글자 Noto) → 새 게임 대사 → (가능하면 세이브 불러와) 메뉴·상태·아이템 화면 캡처. `local/feedback/integrate2/`.
6. 보고서 REPORT-integrate2.md. 커밋은 지휘자가 한다.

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
