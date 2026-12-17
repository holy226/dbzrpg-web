# QA14 — 타이틀로 돌아가기

## 결과

★ 일시정지 메뉴에 「타이틀로 돌아가기」를 추가했다. 지정된 확인 문구에 동의하면 메뉴를 닫고 게임을 재개하여 타이틀로 돌아간다. 취소하면 일시정지를 유지한다. 페이지를 새로고침하지 않는다. 세이브 복원 중에는 실행을 차단한다.

실제 mkxp-z 코어에서 8개 상황의 복귀·이어하기·카드 선택과 새 게임을 확인했다. 별도 시험에서 실제 `마광포` 필살기 처리 중 복귀도 확인했다. 게임 캡처 31장, 코어 단언 31개가 통과했다.

## 구현

- `app/src/main.ts`, `title-return.ts`: 버튼, 확인창, 실패 표시, 복원 후 버튼 비활성화.
- `app/src/runner.ts`: Ruby가 만든 `.web-title-ready`를 찾아 실제 WasmFS 경로의 `.web-title-return`에 1바이트를 기록한다. 패드·8BitDo 매핑과 연결하지 않아 패드 입력으로 신호를 만들 수 없다. C 실행 명령을 직접 호출하지 않는다.
- `patches/title_return.rb`: `Graphics.update`에서 최대 초당 10회 신호를 확인한다. 네이티브 `Graphics.wait`는 프레임별 update로 분할한다. `Request < Exception`을 Main 바깥까지 전달하여 내부 루프를 중단한다. 오디오 4종을 정지하고 Window/Sprite/Plane/Tilemap/Viewport/Bitmap을 정리한다. 프레임 속도·밝기·캐시·Main 이후 생성된 게임 전역을 초기화하고 Main만 재시작한다. 오프닝 플래그는 false로 해제한다.
- `display-profile.ts`: preload 마지막에 등록했다. `DISPLAY_PROFILE=noto-h2-v3`는 유지했다. **번들 이전 필요**. 기존 자동 이전 경로의 내용 비교로 새 패치를 넣는다.

## 실제 코어 증거

서버 `http://127.0.0.1:8821/dbzrpg/`, 공유 CDP `9222`에서 독립 context를 사용했다. Chrome 명령줄의 `--mute-audio`를 확인했다.

| 상황 | 복귀 전 → 타이틀 → 이어하기·카드 선택 |
|---|---|
| 필드 | `after/field-{source,title,resumed}.png` |
| 전투 명령 선택 | `after/battle-{source,title,resumed}.png` |
| 전투 연출 내부 | `after/animation-{source,title,resumed}.png` |
| 상태 화면 | `after/status-{source,title,resumed}.png` |
| 줄거리 메시지 페이지 대기 | `after/message-{source,title,resumed}.png` |
| `Graphics.wait(36000)` | `after/wait-{source,title,resumed}.png` |
| 실제 `Scene_Db_Card_lot.input_loop_run` | `after/input-loop-{source,title,resumed}.png` |
| 오프닝 플래그가 true인 OP 맵 진입 상태 | `after/opening-{source,title,resumed}.png` |
| 실제 마광포 처리 80프레임 경과 중 | `skill/animation-{source,title,resumed}.png` |

경로 기준은 `local/feedback/qa14/`이다.

- `after/result.json`: 26개 단언·26장, 확인 취소 시 정지 유지, 페이지 이동 0회, 세이브·설정 SHA-256 보존.
- `skill/result.json`: 5개 단언·5장, 페이지 이동 0회, 세이브·설정 보존, context 종료 및 CDP 연결 해제 확인.
- `skill/console-live.txt`: `[QA14_TECHNIQUE] action=41 name=마광포`와 이어지는 요청·정리·타이틀·이어하기 로그.
- `after/new-game.png`, `skill/new-game.png`: 실제 `command_new_game` 후 시작 대사 화면.
- `verification.json`, `contact-sheet.jpg`: 8상황 결과와 화면 모음. Ruby 수신 로그부터 타이틀 준비까지 6.080–6.738초였다. 이 Windows 소프트웨어 렌더링 Chrome에서의 값이다.
- 각 `console-live.txt`, `console.txt`, `diagnostic.txt`: 실행 로그. 최종 실행에 Ruby 예외·WASM OOB·페이지 예외는 없었다. 초기 GL→GLES 폴백 및 playlist 경고는 기록되어 있다.

이어하기는 원래 `command_continue` → `Scene_File#do_load`로 Save1을 읽었다. 이후 로컬 계측이 필드를 구성하고 실제 `Field_Main#WinKeyState('C')`로 카드 선택을 진행해 상태 1을 단언했다. 전투는 난수 시드를 고정했고 초기 공통 이벤트 38/205는 계측에서 생략했다. 필살기 시험은 로컬 계측으로 공격을 구성했으며 실제 필살기 루틴 안에서 중단했다. 사용자 세이브와 원본 번들은 읽기 전용으로 복사했다.

Save1.rvdata와 WebSettings.ini의 해시는 전후 동일했다. `.web-title-ready`와 `.web-title-return`은 별도의 제어 표식이며 세이브 백업 대상이 아니다. 원본 번들·세이브 ZIP의 전후 해시는 각 `fixture/source-hashes.json`, `skill-fixture/source-hashes.json`을 만드는 과정에서도 비교했다.

## 조사와 수정 근거

- native `raise Reset`은 원본 클래스 스크립트를 재평가하면서 `137:マップ軽量化`의 `resize_screen` 별칭이 재귀 호출되어 종료했다. 증거: `probe/diagnostic-current.txt`. 따라서 클래스는 재평가하지 않고 Main만 다시 실행한다.
- `Audio.__reset__` 등 내부 API는 샌드박스에서 사용할 수 없었다. 증거: `reset-api-failure.txt`. 공개 정지·dispose API로 전환했다.
- Ruby `/Save` 절대 경로 삭제는 EIO를 냈다. 신호를 0으로 덮어써 소비한다.
- 첫 복귀 뒤 두 번째 JS `writeFile` 요청이 실제 OPFS에서 `[0,1]`로 관찰됐다. `open('w')`와 위치 0을 지정한 `write`, `finally close`로 수정했다. 증거: `signal-write-investigation.json` 및 최종 반복 복귀 로그.
- 독립 읽기 검토가 지적한 OP 플래그 보존 문제를 수정했다. 최종 OP 사례에서 타이틀 명령창 존재, 플래그 해제, 이전 게임 객체 교체와 렌더 객체 disposed 상태를 단언했다. 나머지 실기기·다중 게임 namespace·배포·커밋은 코드 검토 판정 범위 밖이었으며 실기기와 다중 namespace는 이번 실행 시험도 하지 않았다.

## 자동 검증

`app`에서 다음을 실행해 모두 종료 코드 0을 확인했다.

- `npm test`: 30파일, 205시험 통과. 증거: `local/feedback/qa14/npm-test.txt`, `npm-test-exit.txt`.
- `npx tsc --noEmit -p .`: 통과. `typecheck.txt`, `typecheck-exit.txt`.
- `npm run build`: 통과. `build.txt`, `build-exit.txt`.

확인 취소/승인, 신호의 위치 0 기록·닫기·재개 순서, 준비 표식 탐색, 준비 전·복원 중 차단, 번들/preload 등록을 시험했다. 기존 preload 순서 시험도 새 등록에 맞췄다. 실제 코어 재현 도구는 `tools/qa14-prepare.py`, `qa14-probe.rb`, `qa14-harness.mjs`이다. 필살기 추가 시험은 `QA14_SKILL=1`, `QA14_FIXTURE=local/feedback/qa14/skill-fixture`, `QA14_OUT=local/feedback/qa14/skill`, `QA14_EXPECTED_TESTS=5`로 실행했다.

## 한계 및 인계

아이폰 Safari/PWA 실기기·실물 8BitDo·모든 이벤트/필살기 전체를 시험한 것은 아니다. OP 사례는 오프닝 플래그가 켜진 맵 진입 상태이며 전체 OP 이벤트를 재생한 시험은 아니다. 음소거를 유지했으므로 실제 출력 소리를 청취한 검증은 하지 않았다.

게임 자산은 `local/`에만 보관했으며 Git 추적 목록에 없다. push·배포·게임 EXE/DLL 실행·설치·유료 결제는 하지 않았다. QA14에서 멈추며 다음 단계는 지휘자 검토 대상이다.

커밋 시도 결과는 아래에 기록한다.

- `git add` 종료 코드128: 공통 Git 메타데이터 `D:/격신프리저2/rpg-web/.git/worktrees/rpg-web-int2/index.lock` 생성 권한 거부.
- `git commit --only` 종료 코드1: add에 실패하여 신규 파일들이 Git에 알려지지 않았다는 pathspec 오류. 커밋은 생성되지 않았다.
- 증거: `local/feedback/qa14/git-add.txt`, `git-commit.txt`, `git-exits.txt`, `git-status-before.txt`, `tracked-local.txt`, `git-ignore.txt`. 지휘자 커밋 필요.
