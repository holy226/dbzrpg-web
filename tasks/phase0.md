# 1단계(phase0): PC 브라우저에서 타이틀 화면 띄우기 — 실행기 검증

먼저 `AGENTS.md`를 읽고 규칙을 지켜라.

## 할 일
1. `.gitignore`에 `local/`, `node_modules/`, 빌드 산출물 중 큰 것(emsdk 등)을 넣는다.
2. 원본 zip을 `local/game/`에 푼다(일본어 파일 이름 보존). `Game.rgss2a`도 `local/game/` 안 원래 자리에 그대로 둔다.
3. 브라우저에서 RGSS2(VX)를 돌릴 실행기를 고른다. 후보와 조사 순서:
   - **mkxp-z의 libretro 코어를 Emscripten으로 빌드한 판** (예: https://white-axe.github.io/mkxp-z-libretro-emscripten , 소스는 mkxp-z 저장소의 libretro 관련 브랜치·문서). 미리 빌드된 wasm을 받을 수 있으면 먼저 그것으로 시험한다.
   - pulsejet/mkxp-web는 RGSS1(XP) 전용이라고 알려져 있으니 후순위.
   - 그 밖에 더 나은 것이 있으면 근거와 함께 제안한다.
   - 받는 코드·바이너리는 출처(URL, 커밋, 라이선스)를 `PROGRESS.md`에 적는다.
4. 로컬 웹 서버(예: `npx http-server` 또는 vite)로 띄우고, **Chrome(Playwright 헤드리스 가능)에서 이 게임의 타이틀 화면이 그려지는지** 확인한다.
   - `Game.rgss2a`를 그대로 읽을 수 있으면 그대로, 안 되면 풀어서 넣는 방식으로.
   - 스크립트 오류가 나면 오류 원문과 해당 스크립트 이름·줄을 기록한다. `Win32API` 때문이면 최소한의 대체 스크립트(루비)로 우회해 본다. 원본 Scripts.rvdata는 고치지 말고, 덮어쓰기용 패치를 `patches/` 아래 따로 둔다(패치 코드는 우리가 쓴 것이라 커밋 가능, 원본 스크립트 전문 복사는 금지).
5. 가능하면 타이틀에서 「はじめから(처음부터)」를 눌러 첫 장면까지 들어가 본다(키보드 입력).

## 산출물
- `local/shots/phase0-*.png` 스크린숏(타이틀, 가능하면 첫 장면).
- `REPORT-phase0.md`: 고른 실행기와 이유, 실행 방법(명령), 확인한 것/못한 것, 오류 목록, 아이폰 Safari에서 예상되는 문제(wasm 크기·메모리·오디오 ogg/mid 재생·SharedArrayBuffer 필요 여부 등), 다음 단계 제안.
- 우리가 쓴 코드는 커밋한다(게임 자료 제외 확인 후).

## 하지 말 것
- 2단계 이후 일(PWA, 가상 패드, 아이폰 최적화)은 하지 말고 보고서에 제안만 적는다.
- 시간을 너무 쓰는 빌드가 막히면(예: 2시간 이상 진전 없음) 멈추고 그때까지의 상황을 보고서에 쓴다.
