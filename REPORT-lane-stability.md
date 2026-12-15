# 레인 3 — 장시간 안정성 및 저장 검증

2026-12-15 · `lane/stability` · 시험 서버 `http://127.0.0.1:8803/dbzrpg/`

**전체 실행 판정은 `REVIEW`다.** 장시간 soak 뒤 재가져오기 첫 실행의 검은 화면 정체가 남았다. `run8/analysis-full.json`은 soak 밖 정지 후보를 `STALL_OUTSIDE_SOAK`로 검출하며 단일 soak만 `PASS`다.

20분 장시간 관측 기준은 충족했다. run8의 1,480.996초에서 포커스 누락과 잘못된 입력 구간을 제외하고, 겹치는 표본 간격 전체까지 버린 보수적 활성 시간은 **1,282.322초(21분 22.322초)**다. 해당 soak의 OOB·페이지 오류·정지 후보는 0건이었다. 실제 필드 이동, 줄거리, 적 2명이 있는 전투 메뉴를 화면으로 확인했다. 전투 승리는 검증하지 않았다.

저장 데이터는 새로고침과 재가져오기 뒤에도 유지됐지만, **재가져오기 직후 첫 실행에서 100초 이상 검은 화면 정체가 발생했다.** 새로고침 재시도에서는 같은 저장을 필드로 불러왔다. 장시간 구간의 분석기 `PASS`를 이 정체 해결이나 전체 수명 주기 무결함으로 확대하지 않는다. 제품 코드는 변경하지 않았다.

## 범위와 환경

- `tasks/lane-stability.md`에 따라 실제 게임 입력, 메모리·오류·정지 계측, 기존 OOB 재현 시도, 저장 유지 시험을 수행했다.
- 기존 앱과 441,422,259바이트 `.mkxpz` 묶음을 읽기 전용으로 사용했다. 원본·추출 자료·세이브·실행 화면·로그는 모두 무시된 `local/` 아래에 있다.
- 공유 Chrome 158의 새 독립 context, 390×844 모바일 viewport, 터치 사용 설정으로 실행했다. 다른 레인의 탭과 공유 Chrome 프로세스는 종료하지 않았다.
- 전용 Chrome 직접 실행은 `spawn EPERM`, PowerShell 실행은 ChromeIPC 접근 거부로 실패했다. 따라서 **Chrome 프로세스 종료 후 동일 프로필 재시작 시험은 미검증**이다. 증거: `local/feedback/lane-stability/dedicated-chrome.txt`.
- iPhone Safari/PWA 실기기, OS 메모리 압박, 실제 앱 전환, Bluetooth 패드는 이번 환경에서 검증하지 않았다.
- 사용자 규칙은 시험 Chrome의 `--mute-audio` 사용을 요구한다. 공유 Chrome의 `Browser.getBrowserCommandLine`은 `--enable-automation` 부재로 거절돼 기존 프로세스의 mute flag는 **미확인**이다(`shared-chrome-mute.json`). 실행 중 AudioContext의 무음 출력 `sinkType: none`과 후속 초기화의 `fulfilled`/`running`/`none`은 확인했다(`silent-output-verification.json`, `silent-init-registration.json`). 이는 시작 인자 확인이나 실기기 청음을 대신하지 않는다. 등록 helper PID 28120을 종료했고, 시험 context를 닫은 뒤 등록 대상 target 소멸을 읽기 전용 조회로 확인했다. 공유 Chrome 프로세스와 다른 탭은 종료하지 않았다.

## 구현한 시험 도구

- `tools/stability-harness.mjs`: 실제 UI 입력, 10초 표본, 화면 PNG·SHA-256, WASM 크기, 두 JS heap 계측값, AudioContext 상태, 오류 기록, OPFS 세이브 해시, 가져오기·복원·백업·새로고침 및 반복 실행을 기록한다.
- `tools/stability-analyze.mjs`: 전체 실행 시간과 개별 soak 시간을 분리한다. 단일 구간 1,200초 이상, 활성 관측 1,200초 이상, 표본 간격·양끝 공백 30초 이하, 필수 메모리 값, 화면 변화가 있어야 통과한다. 30초 이상 동일 화면은 사람이 검토할 `REVIEW`로 남긴다.
- `tools/stability-analyze.test.mjs`: 24개 회귀 시험. 준비 시간을 플레이로 세거나, 긴 관측 누락·숨김·메모리 누락·동일 화면을 자동 통과시키지 않는지 검증한다. soak 밖의 후속 정체도 전체 실행의 `REVIEW`에 반영한다.
- 재실행 방법과 계측 한계는 `tools/README-lane-stability.md`에 설명했다. 실제 입력 시나리오와 실행 중 변경은 `local/feedback/lane-stability/run8/actions.jsonl`에 보존했다.

독립 검토에서 초기 시나리오 예외의 종료 코드 0, 콘솔 OOB 누락, 불충분한 관측의 거짓 PASS, 종료 표본·정리 실패 위험을 발견했다. 예외를 오류 로그와 종료 코드 1로 전달하고 콘솔 치명 오류를 수집하며, 분석 조건과 정리 처리를 강화했다.

실패 JSON 시나리오의 수정 전/후 실행은 `harness-red/`, `harness-green/` 및 대응 `.txt`에 있다. `console-regression/`의 OOB 문자열은 **도구 오류 감지를 검증하기 위해 주입한 합성 메시지**로, 실제 게임 OOB 재현이 아니다. 제품의 `app/` 코드는 변경하지 않았다.

실행 중 추가로 발견한 도구 오류도 수정했다. 중첩 JSON 배열이 동작 없이 반복 횟수만 올리던 입력은 이제 거부한다(`invalid-command-regression/`, 종료 코드 1). 준비 대기가 이전 실행의 `Found display driver`를 읽던 문제는 `[이전 실행]` 접두 행을 제외하도록 수정했다. 이전 실행 로그만 주입한 `stale-ready-regression2/`에서 300ms 시간 초과와 종료 코드 1을 확인했다. 최초 `stale-ready-regression/`은 PowerShell 인코딩으로 시험 입력이 잘못돼 검증 근거에서 제외했다. 이 수정은 하네스의 판정을 고친 것이며 아래의 앱 실행 정체를 해결한 것은 아니다.

최종 수명 주기 검토에서 soak가 통과한 뒤의 정체를 전체 `PASS`로 잘못 표시하던 분석기 문제도 발견했다. 실제 형태의 회귀 시험이 수정 전 실패함을 `lifecycle-stall-red.txt`에 보존하고, soak 밖 30초 이상 동일 화면 후보도 전체 `REVIEW`가 되도록 수정했다. 최종 24개 시험에서 실패는 0개다. 초기 `analysis-soak.json`은 후속 시험 전 수집 시점의 원본 결과로 보존했고, 전체 실행 판단은 후속 자료를 포함한 `analysis-full.json`을 사용한다.

## 실제 장시간 실행

run8의 soak는 2026-12-15 **11:42:53.225Z부터 12:07:34.221Z까지** 실행됐다. 요청은 1,320초였고 마지막 긴 입력 사이클을 마친 실제 구간은 1,480.996초였다. 준비·가져오기·타이틀 탐색 시간과 후속 새로고침은 이 구간에 포함하지 않았다.

| 항목 | 결과 |
| --- | ---: |
| soak 실측 | 1,480.996초 |
| 초반 포커스 누락 제외 | 80.265초 |
| 잘못된 중첩 배열 입력 제외 | 81.478초 |
| 총 제외 | 161.743초 |
| 제외 후 벽시계 | 1,319.253초(21분 59.253초) |
| 원본 활성 관측 | 1,452.178초 |
| 제외 구간과 겹친 시간만 차감한 활성 관측 | 1,293.499초 |
| 겹치는 활성 표본 간격 17개 전체를 버린 보수적 활성 관측 | **1,282.322초(21분 22.322초)** |
| soak 표본 / 최대 간격 | 148개 / 15.566초 |
| 시작·끝 관측 공백 | 3.064초 / 6.073초 |
| OOB / pageerror / 수집된 명령 오류 / 정지 후보 | 0 / 0 / 0 / 0 |

포커스 제외 구간은 11:42:53.225Z–11:44:13.490Z, 잘못된 입력 구간은 11:53:50.488Z–11:55:11.966Z다. 원본 분석기 결과는 `PASS`/종료 코드 0이며, 위 두 구간을 별도로 제외한 보수적 계산도 1,200초를 넘는다. 잘못된 배열은 당시 오류로 기록되지 않는 하네스 문제였으므로 오류 0건과 입력 성공을 동일시하지 않았다.

기록된 **271 raw cycles 중 252회는 잘못 중첩된 배열에 따른 무동작 반복**이다. 271회를 성공한 플레이 반복 수로 사용하지 않는다. 명령 요청은 1,050건이며 지정 제외 구간 안 537건, 밖 513건이다. `key` 386, `wait` 434, `repeat` 14, 합성 `visibility` 48, `audio` 48, `eval` 301, `shot` 40, `down`·`up` 각 6, `soak` 1로 기록됐다. 한 요청에 여러 항목이 있어 종류별 합계는 요청 수와 다르며, 모두 완료·성공 횟수가 아닌 요청 횟수다.

스크린숏에서 실제 필드 이동(`final-move-00.png`), 줄거리(`story-entry.png`), 랜덤 전투의 적 2명과 전투 메뉴(`final-move-03.png`)를 직접 확인했다. 전투 승리·전체 진행 경로는 미검증이다.

근거 폴더는 `local/feedback/lane-stability/run8/`다. `analysis-soak.json`은 원본 분석 결과, `analysis-soak-exclusions.json`은 지정 제외 구간과 보수적 계산이다. 원자료는 `soak.jsonl`, `soak-summary.json`, `metrics.jsonl`, `actions.jsonl`, `screens.jsonl` 및 화면 PNG에 보존했다.

아래 통계는 **soak 안의 148개 표본만** 사용했다. 단위는 MiB(1,048,576바이트)다.

| 계측값 | 첫 표본 | 최솟값 | 최댓값 | 끝 표본 |
| --- | ---: | ---: | ---: | ---: |
| WASM 버퍼 합계 | 588.875 | 588.875 | 588.875 | 588.875 |
| JS heap used | 49.985 | 47.953 | 53.937 | 50.834 |
| JS heap total | 51.777 | 50.497 | 56.322 | 53.771 |
| CDP JS heap used | 7.142 | 5.892 | 10.689 | 8.895 |
| CDP JS heap total | 8.922 | 8.063 | 13.063 | 11.813 |

WASM은 관측된 `WebAssembly.Memory` 버퍼 용량으로 617,480,192바이트가 유지됐다. JS heap과 단순 합산해 전체 브라우저 메모리라고 표현하지 않는다. GPU·워커 전체·프로세스 RSS 및 iOS 사용 가능 메모리는 측정하지 않았다. 후속 새로고침 직후 JS heap이 일시 증가했다가 감소한 표본은 이 표에 섞지 않았고, 전체 최댓값만으로 누수를 확정하지 않았다. 워커가 렌더링하므로 메인 문서의 `draws=0`은 멈춤 증거가 아니며 화면 해시와 PNG를 함께 검사한다. 동일 화면 30초 이상은 정상 정적 장면일 수도 있어 `REVIEW` 후보이며 자동 PASS를 막는다. 이번 soak에는 해당 후보가 없었다.

## 기존 OOB 재현 시도

기존 phase3의 `memory access out of bounds`는 640×480 전환과 threaded audio 재초기화 직후 기록돼 있었다. 메모리 부족이라는 원인은 확인되지 않았다. phase4의 읽기 캐시는 이 실패 이후 추가됐으므로 과거 실패의 원인으로 지목할 수 없다.

| 시험 | 반복/관찰 | 결과 |
| --- | --- | --- |
| 시작 직후 저장 관리/계속 | 24회 / 62.6초 | OOB·페이지 오류 관측 없음 |
| 시작 직후 합성 visibility 전환 | 25회 / 60.8초 | OOB·페이지 오류 관측 없음 |
| 시작 직후 소리 버튼 전환 | 24회 / 61.1초 | OOB·페이지 오류 관측 없음 |
| 640×480 전환 직후 저장 관리/계속 | 28회 / 94.0초 | 오디오 재초기화와 조작이 겹쳤으며 이후 타이틀 렌더링 확인 |
| 640×480 전환 직후 합성 visibility | 19회, 94.5초 표본까지 | 그때까지 OOB 없음. 후속 수집 중 CDP 연결 종료로 **불완전** |

초기 기본 2회차는 경계 시험을 우선하면서 중단했다. 경계 audio 시험은 연결 종료 뒤 실행하지 못했다. 이 둘을 성공으로 세지 않았다. `startup-race/README.md`, 각 실행의 `samples.jsonl`, `diagnostic-log.txt`, PNG가 근거다.

11:36Z경 별도 run5도 같은 공유 CDP에서 종료 오류를 받았다. 해당 시점까지 게임 OOB·page crash 기록은 없고 endpoint는 다시 응답했다. 공유 실행 환경 중단으로 분류했지만 구체적인 종료 원인은 확정하지 못했다. 게임이 장시간 안정적이라고 증명하는 결과로 사용하지 않았다.

run8에서는 위 장시간 구간의 합성 visibility·audio 요청 각 48회와 후속 새로고침·재가져오기·저장 불러오기를 수행했다. OOB는 재현하지 못했으며, 후속 재가져오기 첫 실행에서는 아래의 별도 정체를 관측했다. **미재현은 해결됐다는 뜻이 아니다.** 원인 없는 제품 수정을 추가하지 않았다. 합성 `visibilitychange`는 iOS의 실제 백그라운드 정지·메모리 회수·오디오 중단을 재현하지 않는다.

## 저장 안전성

기존 검증 세이브를 시작점으로 복원한 뒤 게임 메뉴에서 새로 저장했다. `Save1.rvdata`는 167,212바이트에서 172,781바이트로 바뀌었다.

| 시점 | Save1.rvdata SHA-256 |
| --- | --- |
| 시작 세이브 | `5ad0af3d86469da532bb8361306327525312cf2c87f48e124f9b9d7c206e0e40` |
| 실제 새 저장 | `897117c381a60eff427ec81fbcac8ee9f2e47a7532aa2b974946c8d62eb77104` |

`fresh-save.json`, `fresh-saved.png`, `fresh-save-backup.zip`, `backup-verification.json`에 저장 화면·OPFS 해시·실제 내보내기 결과를 남겼다. 이후 모든 단계에서 `Save1.rvdata` 172,781바이트와 새 저장 해시 `897117c381a60eff427ec81fbcac8ee9f2e47a7532aa2b974946c8d62eb77104`가 동일했다.

| 단계 | 데이터 증거 | 실제 불러오기 화면 |
| --- | --- | --- |
| soak 종료 | `after-soak.json` | 기존 실행 유지 |
| 새로고침 후 | `after-reload.json`, `after-reload-loaded.json` | `after-reload-loaded-field.png`: 필드 확인 |
| 재가져오기 첫 실행 | `after-reimport.json`, `after-reimport-loaded.json` | `after-reimport-loaded-field.png`: **검은 화면, 성공 아님** |
| 새로고침 재시도 | `after-reimport-retry-loaded.json`, `lifecycle-final.json` | `after-reimport-retry-field.png`: 같은 저장으로 필드 확인 |

새 저장·soak 종료·재가져오기 재시도 후의 ZIP 3개(`fresh-save-backup.zip`, `after-soak-backup.zip`, `after-reimport-retry-backup.zip`)도 별도로 보존했다. 독립 검토는 JSON 9개와 ZIP 3개의 경로·크기·SHA-256 및 ZIP CRC를 비교해 모두 일치하는 `PASS_HASH_PRESERVATION`으로 기록했다(`local/feedback/lane-stability/save-lifecycle-review.json`). 데이터 해시 일치와 게임의 실제 필드 로드는 분리해 판정했다. Chrome 프로세스 종료 후 동일 프로필 재실행은 위 환경 제한 때문에 미검증이다.

## 재가져오기 첫 실행 정체와 후속 항목

12:08:41Z(KST 21:08:41) 새로고침 후 번들을 재가져오고 12:08:53Z에 시작했다. WASM은 초기 128MiB, AudioContext는 0개인 채 검은 화면이 100초 이상 유지됐다. 현재 실행의 마지막 출력은 OPFS mount와 `Setting real canvas size`였고 `Found display driver`는 없었다. `reimport-start-stall.png`, `reimport-start-stall-log.txt`, `reimport-start-stall-saves.json`에 보존했다. 이 사건에서 OOB는 관측하지 않았다.

최종 분석은 generation 4의 동일 검은 화면을 **109.998초/14표본**으로 검출했다. `analysis-full.json`의 전체 결과는 `REVIEW`, 사유는 `STALL_OUTSIDE_SOAK`다. 화면 해시만으로는 정상 정적 장면과 정체를 확정 구별할 수 없지만, 이 구간은 화면·128MiB·AudioContext 0개·현재 실행 초기화 로그의 중단을 함께 확인한 미해결 정체다. soak의 정지 후보 0건과 섞지 않는다.

당시 하네스가 이전 실행의 준비 로그를 읽는 문제는 위 회귀 시험으로 수정했다. 그와 별개로 앱의 시작 Promise 완료와 초기 출력 몇 줄만으로 준비 상태가 참이 되어, 이 정체 중 **20초 무출력 경고가 나타나지 않는 문제**를 확인했다. 제품 코드는 변경하지 않았으며, 실제 렌더링 준비를 구분하는 앱 상태 판정과 정체 진단 보완은 후속 항목이다.

정체 원인은 미확정이다. 가져오기 경로의 읽기 조사에서는 파일 닫기, 이전 데이터 삭제, 임시 자료 정리가 `done` 알림과 워커 종료보다 먼저 처리됐다. 열린 핸들이 남았다는 직접 근거는 없다. 코어 OPFS root Promise 또는 proxy 완료 대기는 조사 후보일 뿐, 이번 로그로 원인이라고 단정하지 않는다. 새로고침 재시도에서 현재 실행 로그에 따른 약 589MiB 초기화와 실제 필드 로드를 확인했지만 첫 실행 정체를 해결했다고 보지 않는다.

## 검증과 남은 한계

- 앱 단위 시험: 9개 파일, **64개 통과** (`unit-tests-final.txt`).
- 형 검사와 프로덕션 빌드: **종료 코드 0** (`typecheck-final.txt`, `build-final.txt`, `check-exit-codes.json`).
- 분석기 회귀 시험: **24개 통과** (`analyzer-tests-final.txt`). 이 환경의 자식 프로세스 제한 때문에 `node --test --test-isolation=none`을 사용했다.
- 위 로그는 모두 `local/feedback/lane-stability/` 아래에 있다.
- 실제 Chrome 프로세스 재시작, iPhone Safari/PWA 실기기와 메모리 압박은 미검증이다. `AudioContext` 상태는 청음 성공을 의미하지 않는다.
- Game.exe/DLL 실행, 패키지 설치, push·배포는 하지 않았다. 사용자 기존 `AGENTS.md` 변경은 그대로 보존한다.
- `git ls-files local` 결과는 비어 있고 `local/feedback/lane-stability/run8/analysis-soak.json`과 `app/dist`의 ignore 적용을 확인했다. 제품 `app/` 코드는 이번 레인에서 변경하지 않았다.
- 시험 context는 종료 코드 0으로 닫았고 등록 대상 target 소멸을 확인했다. 무음 helper와 포트 8803 시험 서버도 종료했다. 공유 Chrome 프로세스는 유지했다.

로컬 커밋은 **권한 제한으로 수행하지 못했다.** 지정한 8개 문서·도구 파일만 `git add`하려 했으나, 공용 Git 경로 `D:/격신프리저2/rpg-web/.git/worktrees/rpg-web-lane3/index.lock` 생성이 `Permission denied`로 거절됐다(종료 코드 128). 오류 증거는 `local/feedback/lane-stability/git-add-result.txt`다. 이 Git 경로는 허용된 작업 폴더 밖에 있어 권한을 우회하지 않았다. stage에 추가된 파일은 없으며 `lane/stability`의 작업 파일을 그대로 남겼다. 사용자 기존 `AGENTS.md` 변경은 추가 대상에서 제외했다. 커밋이 만들어지지 않았으므로 커밋 식별자는 없다.

이 레인 이후의 단계는 진행하지 않는다. 전체 `REVIEW`와 미해결 재가져오기 정체를 인계하며, 단일 장시간 구간 `PASS`, 저장 데이터 보존, 재시도 후 실제 불러오기 확인을 각각 구분한다.
