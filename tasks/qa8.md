# QA8 — 글자 아랫부분·윗부분 잘림 전수 검사와 수정

## 사용자 피드백
- 전투 명령 창의 「도망」 아랫부분(받침 ㅇ 아래쪽)이 잘린다. 사용자 사진 기준 「싸우다」「메뉴」는 괜찮아 보이고 「도망」이 잘림.
- "이런 거 몇 개 되는 것 같던데 전수 검사해."
- 이전에 "문장 첫 글자가 잘리는 경우"도 보고됨(재현 못 함). 같이 본다.

## 할 일
1. 원인 파악: 「도망」이 어느 경로로 그려지는지 찾는다(창 draw_text인지, `patches/image_text.rb`의 이미지 글자(文字_* 시트 → Noto 재작성)인지, `text_refinements.rb`인지). 셀 높이(16/24)·`y-4` 보정·창 contents 높이·src_rect 등 어디서 잘리는지 증거(확대 캡처, 좌표 로그)로 밝혀라.
2. 전수 검사: 같은 방식으로 그려지는 **모든** 글자 표면을 찾아 잘림을 기계적으로 검사한다.
   - 최소: 이미지 글자 패치가 다시 그리는 모든 시트/셀(라벨 전체 목록), 전투 명령·메뉴·상점·카드·상태·세이브·타이틀 창의 명령 문자열, 메시지 창 첫 글자.
   - 방법 예: 각 라벨을 실제 코어(또는 같은 글꼴·같은 크기의 브라우저 캔버스)로 그려 셀 경계에서 잉크가 잘리는지(경계 행/열에 잉크 닿음, 글리프 실제 높이 > 표시 높이) 검사. 받침 있는 한글(망·명·방·령 등), g/j/p/y, 괄호, 「」 포함.
   - 결과를 표로: 라벨, 경로, 셀 크기, 잘린 픽셀 수(위/아래/좌/우), 수정 전/후.
3. 수정: 개별 땜질이 아니라 원인 단위로 고친다(예: 셀보다 글자를 작게/세로 위치 보정, 표면 높이 확장, clip 영역 확장). 원본 레이아웃 겹침·다른 글자 침범이 생기면 안 된다. 글꼴은 Noto Sans KR 유지.
4. 시험: 잘림 검사를 자동 시험(vitest 또는 실제 코어 하네스 + 검사 스크립트)으로 남긴다. 고치기 전 실패 → 고친 뒤 통과를 확인.
5. 증거: 전투 명령 창 「도망」 수정 전/후 확대 비교 PNG, 그 밖에 잘림이 있던 화면들의 전/후 비교를 `local/feedback/qa8/`에 저장. 보고서 `REPORT-qa8.md`.

## 참고
- 카드 시트 생성(`app/src/card-art.ts`, `patches/card_art.rb`)은 이번 작업 대상이 아니다. 건드리지 마라(지휘자가 동시에 고치는 중).
- 시험 서버: `cd app && npm run build` 후 `PORT=8829 python tools/serve-phase2.py`(백그라운드) → `http://127.0.0.1:8829/dbzrpg/`. 8821은 지휘자 것이니 쓰지 마라.
- 이전 하네스 예: `tools/qa1-harness.mjs`, `tools/qa7-harness.mjs`, `tools/qa3-*`. 공유 무음 Chrome `http://127.0.0.1:9222`(독립 context만 쓰고 끝나면 닫기).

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
