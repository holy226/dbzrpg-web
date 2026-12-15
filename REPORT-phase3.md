# phase3 — 아이폰 검은 화면 진단

## 결과

`app/`에 화면 진단 기능과 OPFS 동기 접근 실패 시 메모리 실행 경로를 추가했다. 아이폰 실기기의 검은 화면 원인은 아직 확정하지 않았다. 실제 아이폰에서 수정판 진단 기록을 받아야 한다. 커밋·배포는 하지 않았다.

## 변경

- `diagnostics.ts`: console.log/warn/error, window error, unhandledrejection, 실행기 print/printErr를 타임스탬프·출처와 함께 최근 400줄로 보관한다. 순환 객체와 Error 스택을 처리한다.
- `main.ts` / `style.css`: 「진단 기록」 접이식 칸, 복사 버튼, 복사 거절 시 수동 선택 안내, 화면 위 로딩 단계와 빨간 오류/지연 문구를 추가했다. 새 기록이 와도 선택 범위를 유지한다.
- 시작 환경: userAgent, crossOriginIsolated, SharedArrayBuffer, hardwareConcurrency, deviceMemory(미제공 구분), WebGL2/MAX_TEXTURE_SIZE, getDirectory, 워커 동기 핸들 검사, storage.estimate를 기록한다. WebGL 검사는 게임과 다른 캔버스를 쓰고 컨텍스트를 해제한다.
- `runner.ts`: 환경 확인 → 게임 메모리 읽기 또는 OPFS → 실행기 받기/WASM·워커 초기화 → 게임 시작 단계를 기록한다. 20초 동안 실행기 출력이 없거나 준비가 끝나지 않으면 경고한다. 지연 뒤 정상 출력이 재개되면 지연 경고만 해제하고, 실제 예외는 유지한다. abort/exit/WebGL 생성 실패·컨텍스트 손실도 표시한다.
- `opfs-access.ts` / `opfs-probe.worker.ts` / `capabilities.ts`: 임시 파일로 실제 동기 핸들 쓰기·flush·읽기·닫기를 시험한다. 실행기와 같은 함수 인자 수/`mode: in-place` 분기를 검사한다. 실패 또는 워커 5초 시간 초과 때 OPFS 마운트를 요청하지 않고 기존 `gameBlob`/메모리 실행 경로를 쓴다. 기존 세이브도 메모리 파일 시스템에 복원하고 기존 저장 경로로 주기적으로 기록한다.
- 제공 실행기 JS의 `PlatformEmscriptenDoSetWakeLock`: 화면 깨움 요청 Promise의 거절을 처리하고 진단 출력으로 남기도록 보정했다. 해제 때 null도 허용한다. 회귀 시험은 실제 제공 JS에서 해당 함수를 추출해 실행한다. 실행기를 새로 받을 때 보정을 유지해야 한다(`app/README.md`). WASM은 변경하지 않았다.

## 소스 조사와 판단

| 지점 | 확인한 코드 / 판단 |
|---|---|
| 앱 OPFS 선택 | 기존 `app/src/runner.ts`는 getDirectory 성공만으로 OPFS를 선택했다. 워커 동기 접근은 별개이므로 실제 검사와 대체 경로를 추가했다. 아이폰에서 이 실패가 발생했다는 증거는 아직 없다. |
| 시연 사이트 | `local/runner-src/site/nostalgist/src/main.ts:12–23,165–182,332–422`에서 OPFS 빌드 전제, 선택적 메모리 경로, ENV.OPFS_MOUNT와 게임 인자 전달을 확인했다. 앱의 마운트 경로/인자 방식은 이를 따른다. |
| OPFS 구현 위치 | `local/runner-src/mkxp-z/libretro`는 코어 빌드와 패치 중심이다. OPFS JS 구현은 제공된 RetroArch 결합 실행기에 있다. 생성 JS의 `__wasmfs_opfs_init_root_directory`, `__wasmfs_opfs_open_access`를 읽어 워커 getDirectory와 동기 핸들 옵션 분기를 확인했다. |
| 공유 메모리/워커 | 생성 JS는 shared WebAssembly.Memory(초기 134217728바이트, 최대 32768페이지=2GiB)와 모듈 pthread 워커를 사용한다. 격리/SAB가 없으면 명시적으로 막는다. Safari의 실제 메모리·워커 제한이나 이 게임에서의 한계는 미확인이다. 메모리 최대치를 임의로 바꾸지 않았다. |
| 그래픽 | `local/runner-src/mkxp-z/src/core.cpp:1751–1782`는 여러 GL/GLES 컨텍스트를 요청한다. 제공 JS의 Safari WebGL 컨텍스트 판별 코드도 확인했다. 환경 WebGL2/최대 텍스처 크기와 실제 실행기 GL 로그, 컨텍스트 오류를 기록한다. 지원 여부만으로 실제 게임 렌더링 성공을 단정하지 않는다. |
| 확정한 비동기 예외 | CDP에서 Wake Lock 권한 거절이 미처리 거절로 발생했다. 생성 JS는 동기 try/catch만 있어 Promise 거절을 놓쳤다. 실패 시험을 만든 뒤 수정했고, 재시험에서 같은 거절이 로그에만 남고 pageerror는 사라졌다. 이 예외가 아이폰 검은 화면의 원인이라고 단정하지 않는다. |

## 시험과 증거

- `npm.cmd run typecheck`: 통과. `local/feedback/phase3/typecheck.txt`.
- `npm.cmd test -- --reporter=dot`: 6개 파일, 26개 시험 통과. `local/feedback/phase3/unit-tests.txt`. 기록 상한/직렬화/전역 수집/감시/늦은 복구/OPFS 실패·flush 거절/게임·세이브 메모리 경로/SAB 미지원/Wake Lock 거절을 포함한다.
- `npm.cmd run build`: 통과. `local/feedback/phase3/build.txt`. 생성한 OPFS 검사 워커도 배포 캐시 목록에 포함된다.
- 지정한 `127.0.0.1:9222`의 HeadlessChrome 158, 390×844 터치 화면에서 시작 화면, 환경 진단, 펼치기, 실제 클립보드 복사, console 3종과 전역 예외, 최근 400줄을 시험했다. `diagnostics-mobile.png`, `error-mobile.png`, `verification.json` 참조.
- 실제 441,422,259바이트 게임 묶음으로 OPFS 마운트와 게임 오프닝 렌더링/실행기 출력을 확인했다. `game-mobile.png`, `runner-log.txt` 참조. 아이폰/Safari 시험을 대신하지 않는다.
- 별도 서비스워커 차단 컨텍스트에서 격리 헤더를 제공하고 WASM 요청을 지연했다. 20초 무출력 경고와 클립보드 거절 시 수동 선택을 확인했다. `failure-verification.json`, `timeout-mobile.png`, `timeout-log.txt` 참조. 작은 시험용 IndexedDB 레코드만 사용했고 실제 게임의 메모리 방식 장시간 플레이를 검증한 것은 아니다.
- 재현 스크립트: `local/feedback/phase3/check.mjs`, `failure-check.mjs`. 정적 서버는 `tools/serve-phase2.py`를 사용했다. 게임 자료와 모든 화면 증거는 local/ 아래에만 두었다.
- 별도 읽기 전용 코드 검토에서 중요한 확정 버그/회귀 지적은 없었다. 늦은 출력 뒤 경고 해제 사항은 회귀 시험을 추가해 반영했다.

## 남은 문제와 확인 한계

1. 반복 실행 중 입력을 보낸 한 시험에서 WASM `memory access out of bounds`가 발생했다. 새 진단창은 이 오류를 표시했다. `local/feedback/phase3/runtime-error/verification.json`, `runner-log.txt`, `browser-console.txt`, `game-mobile.png`에 실패 증거를 별도 보존했다. 원인 미확정이며 메모리 부족이라고 단정하지 않는다. 성공한 오프닝 시험과 별개로 장시간 안정성은 미검증이다.
2. 초기 시험 스크립트의 서비스워커 제어 페이지 reload는 탐색 이벤트 대기에서 시간 초과가 났다. 최종 기본 진단 시험은 같은 페이지에서 가져오기/실행하도록 했고, 서비스워커 차단 컨텍스트의 reload는 성공했다. 서비스워커 제어 reload 재현은 별도 검토가 필요하다.
3. 아이폰 OS/Safari 버전·저장 여유·실제 OPFS/워커·오디오·메모리 결과를 아직 받지 못했다. 약 421MiB 게임 전체를 메모리에 읽는 대체 경로는 아이폰의 프로세스 강제 종료를 해결하지 못할 수 있다. 프로세스가 강제로 종료되면 메모리 진단 기록도 사라진다.
4. 이번 단계는 진단과 확인 가능한 결함 보완까지다. 다음 검토자는 수정판에서 게임 시작 후 20초 이상 기다린 뒤 「진단 기록 → 복사」 결과를 받아 원인을 좁혀야 한다. 커밋·배포와 다음 단계는 Claude가 진행한다.
