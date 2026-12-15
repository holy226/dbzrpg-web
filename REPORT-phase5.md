# phase5 — 앱 복귀 소리 복구와 가상 패드 재설계

## 결과

`local/feedback/iphone3.txt`를 읽고 소리 복구와 세로·가로 패드를 수정했다. 단위 시험·형 검사·빌드와 헤드리스 실제 게임 검증을 수행했다. 아이폰 실기기의 앱 전환 후 실제 청음은 미확인이다. 커밋·배포 없이 이 단계에서 멈춘다.

## 소리 복구

- `app/src/audio.ts`의 생성자 Proxy로 실행기가 EmAudio 내부에 보관하는 실제 AudioContext들을 추적한다. 표준/접두사 생성자가 같은 경우 래퍼를 공유하고, 서로 다르면 각각 보존한다. 생성자 상속을 유지하고 닫힌 컨텍스트는 추적에서 제외한다.
- 최초 소리 활성화 이후, 페이지가 보이는 상태의 `visibilitychange`, `pageshow`, `focus`에서 모든 `suspended`/`interrupted` 컨텍스트에 `resume()`을 호출한다.
- 자동 재개가 거절되거나 Promise가 미완료인 경우에도 다음 `pointerdown`/`touchstart`에서 다시 시도한다. 문서의 capture 단계에서 받으므로 패드의 `preventDefault()`와 포인터 캡처가 재시도를 막지 않는다. 하나의 컨텍스트가 거절되어도 나머지는 재개한다.
- 활성화 뒤 늦게 생성된 컨텍스트도 재개한다. 재개 실패 때문에 게임 입력을 중단하지 않는다. `main.ts`의 기존 중복 pointerdown 리스너는 제거했다.
- 앱을 숨겼을 때 기존의 일시정지·저장 관리 창을 여는 동작은 유지했다. 돌아와서 「게임 계속」으로 플레이를 재개한다.

## 키 대응과 패드

실행기 `local/runner-src/mkxp-z/src/input/input-retro.cpp:35`의 `mkxpDefaultButtonMapping`과 `app/src/runner.ts`의 키 설정을 직접 대조했다. 용도는 사용자 피드백의 게임 스크립트 사용처를 적용했다.

| 화면 표시 | RGSS | RetroPad | runner 키 |
|---|---|---|---|
| 결정 | C | a | z |
| 취소/메뉴 | B | b | x |
| 대시 | A | x | shift |
| 스카우터·정보(X) | X | y | a |
| 전환(Y) | Y | l3 | s |
| 이전 페이지(L) | L | l | q |
| 다음 페이지(R) | R | r | w |
| 더보기: 기타(Z) / 시작(ALT) | Z / ALT | r3 / start | d / alt |

- 왼쪽 아래에 세로 약 172×172, 가로 176×176 방향 영역을 배치했다. 개별 화살표 사이의 빈틈도 영역으로 사용한다. 한 손가락을 떼지 않고 좌표로 8방향·대각선·중앙 중립으로 바꿀 수 있다. 영역 밖으로 미끄러져도 캡처를 유지한다.
- 오른쪽 아래에 큰 결정(90×90)과 취소(78×70)를 대각선으로 배치했다. 위쪽에 스카우터·정보(X), 전환(Y), 대시를 두고, 패드 영역 위쪽 양 끝에 L/R 어깨 버튼을 뒀다. 드문 입력은 작은 「더보기」에 넣었다.
- 두 손가락과 물리 게임패드는 기존 `InputMux`로 합친다. 다른 입력원이 같은 방향을 누르고 있으면 한 손가락 해제만으로 끊지 않는다. 포인터 취소·비정상 캡처 해제·blur·숨김에서는 방향을 해제한다.
- 누름 표시와 `aria-pressed`, 지원 환경에서 짧은 `navigator.vibrate(8)` 호출을 추가했다. 실제 아이폰 진동은 확인하지 않았다.
- 정상 방향 탭은 마지막 방향 전환부터 최소 80ms 유지해 코어 갱신 사이에 입력이 사라지지 않게 했다. 미끄러짐·중립·취소는 즉시 반영한다. 액션 버튼의 기존 80ms 보장도 유지했다.
- 기존 `runner.ts`의 `video_smooth:false`, `video_scale_integer:false`와 iOS 상단 흐림 대응 여백 CSS를 보존했다. 4:3 게임 화면은 세로 390×292.5, 가로 520×390이다. 가로에서는 패드 일부가 화면 가장자리와 겹친다.

## 검증과 증거

증거 기준 폴더: `local/feedback/phase5/`.

- 전체 단위 시험 **9개 파일, 43개 통과**: `unit-tests.txt`. 오디오 생성 추적·늦은 생성·복귀 세 이벤트·interrupted·거절·미완료 후 터치·닫힘·숨김과 방향 8방향·미끄러짐·다중 입력원·짧은 탭·취소를 포함한다. 기존 Node localStorage ExperimentalWarning이 출력되었으며 시험 실패는 없다.
- 형 검사 및 빌드 통과: `typecheck.txt`, `build.txt`. 기존 OPFS 읽기 캐시 후처리와 서비스워커 해시 생성도 실행했다.
- 수정 전 신규 회귀 시험 **8개 실패** 후 수정 뒤 통과: `tests-red.txt`, `tests-green.txt`. 독립 검토에서 짧은 방향 탭의 80ms 보장 누락을 지적했다. 별도 실패 시험으로 확인한 뒤 수정했고 전체 시험이 통과했다: `short-direction-red.txt`, `review.txt`.
- HeadlessChrome 158, 실제 로컬 게임 묶음을 가져와 OPFS 실행했다. `verification.json`, `headless.txt`, `console.txt`, `runner-log.txt`에 결과를 남겼다. 최종 `pageErrors=[]`, 실행기 오류 안내는 빈 문자열이다.
- 실행기가 만든 **실제 AudioContext 1개**를 `suspend()`한 뒤 세 복귀 이벤트 각각으로 `suspended → running`을 확인했다. 다시 중단한 뒤 패드의 대시 버튼 터치로도 `running` 복귀를 확인했다. iOS 전용 interrupted와 자동 복구 거절/미완료는 단위 시험의 대역으로 검증했다.
- **390×844·844×390**에서 4:3, 패드 하단 배치, 표시 버튼 간 겹침 없음, 화면 밖 잘림 없음, 문서 스크롤 없음 검사 통과: `portrait.png`, `landscape.png`.
- 모의 safe-area 세로 위47/아래34, 가로 좌우47/아래21에서도 위 검사를 통과했다: `portrait-safearea.png`, `landscape-safearea.png`. 추가로 높이가 짧은 가로 844×320/아래21 배치도 검사했다: `landscape-short-safearea.png`.
- 실제 게임 타이틀 메뉴에서 한 손가락으로 아래 → 오른쪽 아래 대각선 → 위 → 중앙으로 미끄러뜨렸다. 눌림 상태는 `[down] → [down,right] → [up] → [] → 해제[]`였으며, 아래에서 「컨티뉴」로, 위에서 「게임스타트」로 커서가 돌아온 화면을 확인했다: `slide-down.png`, `slide-diagonal.png`, `slide-up.png`, `slide-neutral.png`.
- 이어서 **가상 결정 버튼 한 번으로 새 게임 첫 설명창 진입**을 확인했다: `confirm-enters-game.png`. 두 손가락 방향+결정 동시 누름/해제도 검사했다: `multitouch.png`. 필드 보행·전투의 전체 조작을 검증했다고 주장하지 않는다.
- 설명창의 세로·가로, 더보기, 저장 관리 창, 진단 창 화면: `portrait-game.png`, `landscape-game.png`, `more-landscape.png`, `pause-landscape.png`, `diagnostics-landscape.png`. 마지막에 눌린 버튼 없음, 오디오 running, 관리/진단/더보기 닫힘을 확인했다.
- 재현 도구: `check.mjs`, `server.py`, `final-actions.jsonl`, 실제 실행 명령 기록 `actions.jsonl`. 서버는 `127.0.0.1:8797`에서 빌드만 제공하며, CDP의 별도 브라우저 컨텍스트는 시험 후 닫았다. 탐색 중 첫 방향 버튼 경계의 약 2px 겹침과 라벨 줄바꿈을 수정했고, 최종 빌드를 새 컨텍스트에서 다시 검증했다. 초기 결과는 `verification-exploration.json`에 구분했다.

자동 재시험에서 메뉴가 나오기 전 애니메이션 중 방향을 보낸 경우를 발견해, 게임 캔버스의 메뉴/설명창 주황 영역 검출로 각각 기다리도록 보강했다. 마지막 화면도 직접 확인했다.

## 남은 확인과 작업 트리

실제 iPhone Safari/PWA에서 앱 전환 후 청음·자동 재개 거절 상황·홈바 제스처·엄지 도달성, 실제 진동과 Bluetooth 8BitDo는 실기기 재확인이 필요하다. Chromium에서 오디오 상태가 running으로 바뀐 결과를 실기기 청음 성공으로 표현하지 않는다.

게임 자료와 게임 화면 증거는 `local/`에만 두었다. `git ls-files local`은 비어 있고, `local/feedback/phase5/`와 `app/dist/`의 ignore를 확인했다. 게임 EXE/DLL 실행, 폴더 밖 파일 변경, 커밋·푸시·배포는 하지 않았다. 기존 미추적 `.claude/`는 수정하지 않았다. 후속 커밋·배포는 Claude가 검토 후 진행한다.
