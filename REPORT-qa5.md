# QA5 — 가져오기·자동 이전 직후 실행

## 판정

기존 보고서의 128MiB 검은 화면 정체는 이번 유효한 수정 전 9회에서 재현하지 못했다. **원인은 미확정**이다. QA5에서 허용한 안전한 우회인 **게임 파일 교체 성공 → 워커 종료 → 자동 새로고침 → 준비 화면에서 시작**을 적용했다. 근본 원인을 수정했다는 뜻은 아니다.

수정 후 세 시나리오를 각각 3회, 총 **9회 실행했고 초기화 정체는 0회**였다. 각 회차에서 자동 새로고침이 정확히 한 번 발생한 뒤 새 문서에서 시작했다. 게임 FPS·디스플레이 초기화와 함께 9개 캡처의 실제 바다/파도 도입 화면을 직접 확인했고, PNG 비검정·비단색 검사도 통과했다. iPhone 실기기 검증은 아니다.

## 변경

- `app/src/import.worker.ts`: 가져오기는 새 번들 커밋 후 `changed:true`를 보낸다. 자동 이전은 반환된 파일 이름이 기존 `active`와 다를 때만 변경으로 알린다. 최신 번들 확인·실패는 문서 재시작을 요청하지 않는다.
- `app/src/game-file-worker.ts`, `main.ts`: 완료 메시지를 받으면 워커를 종료한 뒤 새로고침한다. 새로고침을 요청한 현재 문서에서는 `displayReady=false`를 유지해 시작을 막는다. 가져오기 시작 시에도 준비 상태와 시작 버튼을 차단한다. 실패하면 기존 번들의 실행 가능 상태를 복원한다.
- 새 문서가 최신 번들을 확인하면 다시 쓰거나 재시작하지 않는다. 게임은 준비 화면의 시작 버튼을 눌러 실행하므로 오디오 활성화의 사용자 동작을 유지한다.
- Ruby 패치와 `DISPLAY_PROFILE` 변경은 없다. 번들 구성 변경을 위한 추가 프로필 인상은 필요하지 않다.

## 조사 결과와 한계

1. 시작 직전 OPFS 파일 목록·크기와 IndexedDB `active`가 일치했다. 재가져오기·실제 이전은 서로 다른 UUID 파일로 전환됐으며 이전 파일은 남지 않았다.
2. 유효 시험의 시작 직전에는 WASM 메모리가 없었고 검사·가져오기 워커가 종료돼 있었다. Web Locks의 held/pending도 비어 있었다. 이 회차들에서는 이전 실행기나 가져오기 워커가 살아 있다는 증거가 없다.
3. 코드상 `createGameSink.commit()`은 writable 닫기와 `active` 저장을 기다린다. 워커는 임시 파일 정리 및 쓰기 잠금 해제 뒤 완료를 통지한다. 이를 시작 직전 파일·잠금 표본으로 대조했다.
4. 읽기 캐시는 Blob 객체 동일성과 블록 위치로 구분한다. 새 File/Blob을 이전 내용과 섞지 않는 기존 `opfs-read-cache` 시험도 전체 시험에서 통과했다. 실제 정체 순간의 내부 OPFS proxy/스레드 스택은 확보하지 못했으므로 코어 교착이나 캐시 문제를 배제했다고 단정하지 않는다.
5. 새로고침 우회는 실행기 모듈·메모리·워커·읽기 캐시를 새 문서에서 생성하도록 경계를 둔다. 이번 반복에서 정체가 재현되지 않았으므로 우회 전후의 성공률 차이로 원인을 입증할 수 없다.

## 실제 브라우저 시험

공유 Chrome 158의 새 context를 회차마다 만들고 종료했다. `chrome://version`에서 `--mute-audio`를 확인했고 기존 무음 보조도 적용했다. 실제 `.mkxpz`는 지정된 원본 경로에서 읽었으며 원본·증거는 저장소에 추가하지 않았다. 포트는 8826이다.

| 시나리오 | 수정 전 유효 시험 | 수정 후 |
| --- | --- | --- |
| 비어 있는 상태 → 가져오기 → 시작 | 3/3 정상 초기화 | 3/3, 자동 재시작 각 1회 |
| 기존 번들 → 재가져오기 → 시작 | 3/3 정상 초기화 | 3/3, 자동 재시작 각 1회 |
| 옛 Galmuri 번들 → 실제 자동 이전 → 시작 | 3/3 정상 초기화 | 3/3, 자동 재시작 각 1회 |

수정 전 증거는 `local/feedback/qa5/before-v2/import-{1,2,3}/`, `before-reimport/reimport-{1,2,3}/`, `before-migration/migration-{1,2,3}/`이다. 재가져오기 보충은 HEAD의 원래 `main.ts`·`import.worker.ts`로 임시 빌드하고 작업 소스는 즉시 수정본으로 복원해 실행했다(`build-baseline-reimport.txt`). 수정 후 증거는 `after/`에 있다. 각 회차의 `old.json`(해당 시), `pre-start.json`, `samples.jsonl`, `final.json`, `canvas.png`에 파일 전환·워커·메모리·runner 출력·화면을 보존했다.

수정 후 시작 클릭부터 완료 표본·캡처까지 18.543–20.626초였다. 최종 WASM 버퍼는 모두 643,301,376바이트(613.5MiB)였다. 정상 프레임 관측 후 조기 종료하며, 미준비 회차만 120초까지 기다린다. 장시간 안정성 시험으로 해석하지 않는다.

준비 판정은 이전 실행 접두 행을 제외한 `Found display driver`, 양수 게임 FPS를 함께 사용한다. 이 로그만으로 검은 화면이 없다고 판정하지 않고 `tools/verify-qa5.py`의 PNG 비검정·비단색 검사 및 contact sheet 직접 판독을 더한다. 메인 전역의 WebGL 그리기 횟수는 실제 렌더링이 워커에 있어 판정에 사용하지 않는다.

### 제외한 예비 회차

- `before/import-1`: 메인 WebGL 횟수만 사용한 초기 하네스의 잘못된 준비 판정 때문에 중단했다. 게임은 이미 약 614MiB까지 초기화됐다. 정상·실패 통계에서 제외했다.
- `before-v2/reimport-1`: Service Worker/격리 문서에서 Playwright `page.reload()`의 load 이벤트 대기가 30초를 초과했다. 문서 ID 변경과 실제 버튼 준비를 기다리는 방식으로 하네스를 고쳤다. 제품 정체로 세지 않았다.
- `before-rest/reimport-2`: quota 오류로 재가져오기가 실패했는데 기존 번들 실행을 하네스가 성공으로 셌다. 최종 파일 이름 대조가 이를 검출했다. `before-rest` 재가져오기 3회는 최종 통계에서 모두 제외하고 할당량을 조정해 `before-reimport/`에서 다시 수행했다. 하네스와 최종 검증기는 이제 실제 `active` 교체를 필수로 검사한다.
- `before-rest/migration-1`: OPFS 새 출력 작성이 storage quota 오류로 실패했다. 앱은 이전을 보류하고 옛 번들로 실행했으므로 FPS 미관측 120초를 “실제 이전 후 정체”로 세지 않았다. 이어진 회차도 중단했다. 해당 시험 context/원점의 CDP quota를 4GiB로 설정한 후 `before-migration/`에서 실제 `active` 교체를 확인하며 3회를 다시 수행했다. 추정 여유 공간과 실제 쓰기 성공은 구별했다.

## 자동 검증과 재실행

- `npm.cmd test`: **23파일, 165시험 통과**. `local/feedback/qa5/unit-final.txt`.
- `npm.cmd run typecheck`: 종료 코드 0. `typecheck-final.txt`.
- `npm.cmd run build`: 종료 코드 0. `build-final.txt`.
- `python tools/verify-qa5.py`: **18회 통과**, 종료 코드 0. `verification-full.txt`, `verification.json`, `contact-sheet.png`. 수정 전·후 18개 캡처 모두 바다/파도 도입 화면임을 직접 확인했다. 실패한 예비 회차는 위 명시한 대로 제외했다.
- 새 시험 8개는 워커 종료/재시작 순서, 진행·실패·무변경 처리, 실제 워커 완료 메시지의 변경 플래그를 검사한다. 우회 없는 완료 처리의 실패는 `unit-red.txt`, 변경 플래그를 제거했을 때 3개 실패는 `worker-red.txt`에 보존했다. 최종 전체 시험에는 복원한 구현을 사용했다.
- 읽기 전용 코드 검토에서 제품 차단 결함은 발견되지 않았다. FPS와 display driver만으로 화면을 판정할 수 없다는 지적은 별도 PNG 검증으로 반영했다.

빌드 후 무음 공유 Chrome이 실행된 환경에서:

```powershell
$env:PORT='8826'
python tools/serve-phase2.py
# 별도 셸
$env:HARNESS_CDP_URL='http://127.0.0.1:9222'
$env:QA5_OUT='local/feedback/qa5/after'
$env:QA5_EXPECT_RELOAD='1'
node tools/qa5-harness.mjs
python tools/verify-qa5.py --after-only
```

기존 출력과 섞이지 않도록 재시험 전에 자신이 만든 `local/feedback/qa5/after` 증거를 따로 보관해야 한다. 전체 18회 증거 검증은 `python tools/verify-qa5.py`다.

## 인계

iPhone Safari/PWA 실기기, 메모리 압박, 원래 정체의 내부 코어 원인은 미검증이다. 이번 작업은 요청된 우회와 반복 초기화 검증 범위로 한정한다. 기존 20초 준비 경고 판정 문제는 수정하지 않았다.

커밋은 QA5 지시대로 지휘자에게 맡긴다. push·배포·계정/결제·패키지 설치·Game.exe/DLL 실행은 하지 않았다. 기존 미추적 `docs/superpowers/`, `tasks/qa5.md`는 보존한다.

최종 수정본 빌드를 복원했고 시험 context 및 8826 서버를 종료했다. 해당 원점의 Chrome target 0개와 포트 미청취를 확인했으며 공유 Chrome은 유지했다(`cleanup.json`, `cleanup-check.txt`). 원본 번들 SHA-256은 시험 중 체크포인트와 종료 시 일치했다(`source-preservation.json`). `git ls-files local`은 비어 있고, 증거 PNG와 `app/dist`의 ignore 적용 및 `git diff --check` 통과를 확인했다(`repository-check.txt`). 다음 단계는 진행하지 않는다.
