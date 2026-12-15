# phase6 — 8BitDo FlipPad 가상 패드

## 결과

`local/feedback/iphone4.txt`를 읽고 `local/feedback/flippad-layout.png`를 직접 열어 배치·비율·간격을 확인한 뒤 구현했다. 세로를 기본으로 게임 아래 남는 면 전체를 검은 FlipPad처럼 사용한다. 단위 시험 64개·형 검사·빌드와 실제 로컬 게임의 헤드리스 검증을 통과했다. 커밋·배포하지 않고 이 단계에서 멈춘다.

## 배치와 기능

- 세로: 위쪽 `L1 · L2 · R2 · R1`, 가운데 왼쪽 십자키와 오른쪽 `X(위) · Y(왼쪽) · A(오른쪽) · B(아래)`, 아래쪽 `★ · SELECT · START · 체크무늬` 순서다. 십자키는 **156×156 CSS px**, 마름모 버튼은 **지름 60 CSS px**다. 큰 영문 표시와 작은 한글 기능 이름, 검은 버튼과 눌림 표시를 적용했다.
- 가로: 왼쪽에 십자키·L1/L2·★·SELECT, 오른쪽에 마름모·R1/R2·체크무늬·START를 배치했다. 게임과 버튼이 겹치지 않도록 좌우 공간을 확보했다. 844×390에서 게임은 460×345, 모의 실물 패드 연결 후에는 520×390이다. 세로 게임은 390×292.5로 가로폭을 모두 사용한다.
- 표준 실물 패드 연결 시 게임용 가상 버튼을 숨기고 4:3 화면을 최대 크기로 배치한다. 저장 관리와 소리 버튼은 남긴다. 연결 순간 남아 있던 터치 입력을 해제하고 연결 해제 시 가상 패드가 돌아온다. 비표준 패드는 가상 패드를 숨기지 않는다.
- ★는 기존 일시정지/저장 관리 창, 체크무늬는 소리 켜기/끄기다. 진단 버튼은 일시정지 창 안으로 옮겼다. 진단 창이 저장 관리 창 위에 표시되는 것도 확인했다.
- SELECT는 실행기에 별도 고속 기능이 없어 지시의 대체값인 **RGSS Z**에 연결하고 「보조」로 표시했다. 실행기의 고속 키 설정은 변경하지 않았다.

| 버튼 | RGSS / 기능 | RetroPad | 실물 standard 번호 |
|---|---|---|---|
| A | C / 결정 | a | 1 |
| B | B / 취소·메뉴 | b | 0 |
| X | X / 스카우터·정보 | y | 3 |
| Y | Y / 전환 | l3 | 2 |
| L1 / R1 | L / R / 이전·다음 | l / r | 4 / 5 |
| L2 | A / 대시 | x | 6 |
| R2 / SELECT | Z / 보조 | r3 | 7 / 8 |
| START | B / 취소·메뉴 | b | 9 |
| 십자키 | 위·아래·왼쪽·오른쪽 | up / down / left / right | 12 / 13 / 14 / 15 |

물리 버튼별로 입력원을 구분한다. B와 START처럼 같은 기능을 두 버튼이 누르고 있어도 하나를 놓았을 때 다른 입력을 끊지 않는다. 기존 방향 미끄러짐·8방향·중앙 중립·포인터 캡처·멀티터치·최소 80ms 입력 보장·진동 호출을 유지했다.

## 소리와 검토에서 발견한 문제

기존 앱 복귀/다음 터치 소리 복구를 유지하면서 사용자 음소거를 우선하도록 했다. 독립 읽기 전용 검토에서 음소거 중 새 AudioContext가 running으로 생성되는 경우를 발견했고 생성 시 중단하도록 수정했다. 진행 중 resume이 늦게 끝나는 경우도 다시 중단한다.

실제 게임 시험에서는 실행기가 컨텍스트의 `resume()`을 직접 반복 호출해 음소거를 해제하는 문제를 추가로 발견했다. 호출 스택을 기록하고 실패 시험을 작성한 뒤 컨텍스트의 resume 경계에서 음소거 상태를 지키도록 수정했다. 최종 실제 게임에서 **음소거 → suspended 유지 → 복귀/터치 뒤에도 suspended → 다시 켜기 후 running**을 확인했다.

## 검증과 증거

증거 기준 폴더는 `local/feedback/phase6/`다.

- **전체 9개 파일, 64개 단위 시험 통과**, 형 검사·빌드 종료 코드 0: `unit-tests.txt`, `typecheck.txt`, `build.txt`, `check-exit-codes.txt`. 기존 Node localStorage ExperimentalWarning은 출력되며 실패는 없다.
- 실물 지시표의 14개 버튼 입력을 실제 폴링 함수와 InputMux를 통해 시험했다. 중복 기능 동시 누름/해제·연결 해제·비표준 패드, 기존 방향·소리 복구 시험을 포함한다. 기존 시험의 이전 standard 매핑 기대값도 새 지시에 맞췄다.
- 실패 후 수정 증거: `tests-red.txt`, `poll-red.txt`, `mute-race-red.txt`, `engine-resume-red.txt`. 독립 검토 및 조치: `review.txt`.
- HeadlessChrome 158의 별도 컨텍스트에서 실제 로컬 `.mkxpz`를 OPFS에 가져와 실행했다. 최종 `pageErrors=[]`, 실행기 오류 안내 빈 문자열, 눌린 버튼 `[]`, 실제 실행기 AudioContext `running`: `verification.json`, `qa-summary.json`, `headless.txt`, `console.txt`, `runner-log.txt`.
- **390×844·844×390 스크린숏**: `portrait.png`, `landscape.png`. 세로 위47/아래34, 가로 좌우47/아래21 모의 safe-area: `portrait-safearea.png`, `landscape-safearea.png`. 4:3, 방향 영역 최소 크기, 화면 밖 잘림·버튼 간 겹침·문서 스크롤 없음, 가로 게임/버튼 겹침 없음을 자동 검사하고 화면을 직접 확인했다.
- 실제 타이틀 메뉴에서 아래 → 오른쪽 아래 대각선 → 위 → 중앙 미끄러짐의 눌림 상태와 커서 이동을 확인했다: `slide-down.png`, `slide-diagonal.png`, `slide-up.png`, `slide-neutral.png`.
- 실제 게임 **A로 옵션 진입 → B로 타이틀 복귀**, 이어서 **A로 새 게임 설명창 진입**을 확인했다: `options-selected.png`, `confirm-options.png`, `cancel-back-title.png`, `confirm-enters-game.png`. 필드·전투의 전체 조작을 검증했다는 뜻은 아니다.
- 방향+결정 두 손가락 동시 누름/해제: `multitouch.png`. 진동 API 호출은 최종 11회 기록했다. 실제 기기 진동 성공으로 주장하지 않는다.
- 실제 실행기 AudioContext의 복귀 세 이벤트와 패드 터치 후 running 복귀, 음소거 유지/해제: `verification.json`, `sound-muted.png`.
- 표준 Gamepad API 모의 연결/해제, 가상 패드 숨김/복구 및 가로 확대: `physical-portrait.png`, `physical-landscape.png`, `physical-disconnected.png`, `landscape-disconnected.png`. 실제 Bluetooth 연결 시험은 아니다.
- 저장 관리·그 안의 진단·게임 계속: `pause-portrait.png`, `diagnostics-portrait.png`, `final-state.png`.
- 재현: `check.mjs`, `steps.json`, `server.py`, `actions.jsonl`. 초기 배치 탐색 실패와 음소거 원인 조사 결과는 `verification-exploration*.json`, `verification-mute-failure.json`, `headless-mute-failure.txt`에 분리했다. **최종 headless.txt에는 ERROR가 없으며 qa-summary.json은 PASS다.**

## 남은 확인과 작업 트리

실제 iPhone Safari/PWA의 엄지 도달성·홈바 제스처·청음·진동, 실제 Bluetooth 8BitDo FlipPad의 기기별 standard 모드는 실기기 재확인이 필요하다. 이번 소리 검증은 실제 실행기 컨텍스트 상태 확인이며 청음 검증은 아니다.

게임 자료와 게임 화면 증거는 `local/`에만 보관했다. `git ls-files local`은 비어 있고 `local/feedback/phase6/`와 `app/dist/`의 ignore를 확인했다. 게임 EXE/DLL 실행, 폴더 밖 파일 변경, 커밋·푸시·배포를 하지 않았다. 기존 미추적 `.claude/`와 phase5 계획 문서는 수정하지 않았다. 후속 커밋·배포는 Claude의 검토에 맡긴다.
