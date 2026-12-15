# QA4 — 누적 패치 장시간 안정성 검증

2026-12-16 · 작업 폴더 `rpg-web-int2` · 포트 `8825`

**장시간 시험 통과.** 실제 게임을 연속 27분 8.616초 실행했다. 활성 관측은 27분 1.370초이며, WASM 버퍼는 613.500MiB로 유지됐다. 수집 오류·OOB·페이지 오류·크래시·30초 이상 동일 화면 정지 후보는 모두 0건이다. 제품 코드와 Ruby 패치는 변경하지 않았다. 커밋은 지휘자에게 맡긴다.

## 환경과 증거

- 프로덕션 빌드, 공유 Chrome 158의 독립 context, 390×844 모바일 viewport와 터치 설정을 사용했다. `--mute-audio`를 명령줄에서 확인했다. iPhone Safari 실기 시험은 아니다.
- 읽기 전용 원본 번들을 앱으로 가져왔다. 실행 중 OPFS 번들의 `mkxp.json`과 preload 내용 해시를 읽어 현재 파일과 대조했다. Noto, 고화질 배율 2/2/2, 그림자 꺼짐, `noto-h2-v3`, 1280×960 캔버스를 확인했다.
- 누적 화면 패치 8개와 기존 인코딩 패치 2개가 BOM·CRLF 정규화 기준으로 모두 일치했다. 근거: `local/feedback/qa4/active-bundle.json`, `bundle-checks.json`.
- 게임 자료·세이브·스크린숏·계측 코드는 모두 무시된 `local/feedback/qa4/` 아래에 보관했다. 이 보고서와 `PROGRESS.md`만 이번 QA의 저장소 변경이다.

## 장시간 실행

`tools/stability-harness.mjs`를 CDP에 연결해 `soak:1620`으로 실행했다. 2026-12-16 **00:59:21.441–01:26:30.057 KST**가 장시간 구간이다. 준비·가져오기·후속 새로고침 시간은 포함하지 않았다.

| 항목 | 실측 |
| --- | ---: |
| 연속 실행 | 1,628.616초 |
| 활성 관측 | 1,621.370초 |
| 표본 | 163개 |
| 최대 표본 간격 | 10.473초 |
| 시작 / 종료 관측 공백 | 0.679 / 6.567초 |
| 연속 표본의 화면 해시 변화 | 156회 |
| 입력 사이클 | 195회 |
| OOB / 페이지 오류 / 크래시 / 표본 오류 | 0 / 0 / 0 / 0 |
| 정지 후보 | 0 |

195회는 입력 사이클 수이며 성공한 전투·장면 전환 횟수가 아니다. 고정 입력이 예상과 다른 창을 열거나 지도만 펼친 구간도 있어서 화면을 보며 단계 파일을 조정했다. 지도 이동과 카메라 이동을 혼동해 모두 플레이어 이동으로 세지 않았다. 장시간 시험 동안 강제 GC나 객체 일괄 정리를 사용하지 않았다.

기존 분석기는 20분 기준이므로 별도의 `local/feedback/qa4/analyze.mjs`에서 **단일 구간 실측·활성 시간 모두 1,500초 이상**을 추가 검사했다. 분석기 `PASS`와 추가 검사 모두 통과했다. 근거: `run2/analysis.json`, `long-run-checks.json`, `analysis-output.txt`, `run2/soak-summary.json`.

### 메모리 표

장시간 구간 안 표본만 집계했다. 값은 각 구간의 최솟값–최댓값이며 단위는 MiB다.

| 구간 | 표본 | WASM 버퍼 합계 | JS heap used | CDP JS heap used |
| --- | ---: | ---: | ---: | ---: |
| 0–5분 | 30 | 613.500–613.500 | 48.225–52.794 | 6.202–7.893 |
| 5–10분 | 30 | 613.500–613.500 | 47.054–51.552 | 4.970–8.046 |
| 10–15분 | 30 | 613.500–613.500 | 48.781–52.618 | 6.745–8.529 |
| 15–20분 | 30 | 613.500–613.500 | 48.961–52.142 | 6.538–8.515 |
| 20–25분 | 30 | 613.500–613.500 | 48.729–52.250 | 6.678–8.441 |
| 25분–종료 | 13 | 613.500–613.500 | 48.672–52.291 | 6.623–8.710 |

WASM은 643,301,376바이트가 유지됐으며 증가 추세는 관측되지 않았다. JS heap은 구간 안에서 증가·감소했고 마지막 구간도 초반 범위를 지속해서 벗어나지 않았다. 따라서 원인 패치 수정이나 수정 전후 재측정은 하지 않았다.

이 값은 `WebAssembly.Memory.buffer.byteLength`이며 사용 중인 native 할당량이나 미해제 Bitmap 개수가 아니다. GPU·전체 프로세스 RSS·iOS 메모리 압박은 측정하지 않았다. 버퍼가 일정하다는 결과를 모든 누수 부재나 iPhone 종료 방지의 증명으로 확대하지 않는다.

### 실제 확인한 장면

| 경로 | 화면 근거 |
| --- | --- |
| 필드 이동·메뉴 열기/닫기 | `run2/post-summary.png`, `soak-014.png`, `menu-check.png`, `soak-125.png` |
| 실제 전투 최소 3차례, 공격·피격·도주 메뉴·전투 불능 표시 | `run2/soak-007.png`, `soak-095.png`, `soak-102.png`, `soak-130.png`, `soak-138.png`, `soak-140.png` |
| 카드 목록과 선택 변경 | `run2/cards-live.png`, `cards-repeat.png`, `soak-065.png`, `soak-070.png` |
| 능력치 | `run2/status-confirm.png` |
| 실제 줄거리 문장과 페이지 넘김 | `run2/field-01.png`, `reload1-loaded.png`, `reload2-field-final.png` |
| 실제 게임 안 저장 | `controlled-save-screen.png`, `controlled-save-return.png`, `second-save-screen.png`, `second-save-return.png` |

전체 전투 승리 횟수는 판정하지 않았다. 줄거리 텍스트를 확인했으며 모든 NPC 대화 경로를 순회한 시험은 아니다. 시간순 대조용 `contact-sheet.png`와 각 입력의 `run2/actions.jsonl`, 보조 직접 조작의 `control.jsonl`도 보존했다.

## 저장·불러오기와 백업

첫 저장 뒤 새로고침하여 실제 불러오기·줄거리·필드 복귀를 확인했다(`run2/reload1-field-final.png`). 두 번째 실제 저장 뒤 다시 새로고침하여 같은 데이터의 불러오기와 줄거리 문장을 확인했다(`run2/reload2-field-final.png`). 두 번째 새로고침 실행은 줄거리 단계에서 종료했으므로 이 캡처를 필드 화면이라고 판정하지 않는다.

| 세이브 | 크기 | SHA-256 |
| --- | ---: | --- |
| 첫 실제 저장의 Save1 | 178,660바이트 | `8461a3b9aa29ca8ee19297d02d5d4be4b376614a52ef069949aa86c4eac21ef3` |
| 두 번째 실제 저장의 Save1 | 179,172바이트 | `196162ecbd6adf678704cf357a9a4a38c59d03ad667ac45c65b22cfae007319d` |

첫 저장의 `after-soak.json`·`after-reload1.json`·`after-load1.json`은 경로·크기·해시가 모두 같았다. 두 번째 저장의 `second-saved.json`·`after-load2.json`·`final-saves.json`도 모두 같았다. Save_Auto와 설정 파일을 포함한 비교 결과는 `save-checks.json`에 기록했다.

`after-soak-backup.zip`과 `second-save-backup.zip`은 각각 3파일의 경로·크기·해시가 OPFS 목록과 일치하고 ZIP CRC 오류가 없었다(`backup-checks.json`).

추가로 새 독립 context에 원본 번들을 가져오고 두 번째 백업을 복원했다. 실제 타이틀에서 불러오기·줄거리 페이지를 거쳐 **필드까지 복귀**했다(`restore/actual-field.png`). 복원 직후·불러오기 후·필드 도달 후의 3파일 크기와 해시도 두 번째 저장과 같았다(`restore-checks.json`). 일반 실행 `run2/summary.json`과 이 복원 실행 `restore/summary.json`의 오류 목록은 비어 있다.

## 스카우터 보완 시험

일반 플레이 세이브에 스카우터 카드가 없어, 별도의 시험 번들 복사본에서 적의 스카우터 확인 플래그와 Input::X 유지 상태를 활성화했다. 실제 게임의 전투·스카우터 표시 코드를 사용해 생성·표시·종료를 **6회** 완료했다. 캔버스는 모두 1280×960이며 페이지 오류·Ruby 예외는 없고 시험 세이브 해시는 보존됐다.

근거: `scouter/result.json`, `console.txt`, `scouter-1.png`부터 `scouter-6.png`. 준비 공통 이벤트는 시험 코드로 건너뛰고 강제 장면 종료 후 객체를 정리했다. 따라서 이 6회는 일반 플레이 전투 횟수나 제품의 정상 장면 해제·장시간 누수 검증으로 세지 않는다. 27분 일반 플레이 결과와 분리한다.

초기 보완 시험의 파일 대조에서 `legacy_numeric.rb` 불일치가 나와, 10개 Web 패치를 모두 현재 파일의 정규화본으로 다시 넣고 6회 시험을 재실행했다. 후속 조사에서 초기 불일치도 코드 변경이 아닌 BOM·개행 차이임을 확인했다. 초기 결과는 `scouter/initial-check/`에 보존했고 `fixture-patch-difference.txt`의 정규화 후 코드 차이는 없다. 일반 27분 실행 번들은 처음부터 정규화 기준으로 10개 모두 현재 소스와 일치했다.

## 검증·인계

- 앱: `npm.cmd test` **21파일 157시험 통과**, `npm.cmd run build`, `npm.cmd run typecheck` 종료 코드 0. 증거: `unit.txt`, `build.txt`, `typecheck.txt`.
- Python: 24시험 통과(`python-tests.txt`). 안정성 분석기: 24시험 통과(`analyzer-tests.txt`).
- 선택 항목인 스카우터 HP 간격·전각 라벨 추가 보정은 하지 않았다. 스카우터 숫자 간격은 보완 시험 화면에 남아 있다. 안정성 대상 번들을 변경하지 않는 쪽을 택했다.
- 새 제품 Ruby 패치와 DISPLAY_PROFILE 변경이 없으므로 이번 QA 변경으로 인한 새 번들 이전은 필요하지 않다.
- 원본 게임 실행 파일/DLL 실행, 패키지 설치, 커밋·push·배포는 하지 않았다.
- 원본 번들과 시작 세이브 ZIP의 기록 전후 해시가 같았다(`final-evidence-checks.json`). 게임 자료의 Git 추적·배포물 포함은 0개이고 local 증거와 app/dist의 ignore 적용을 확인했다(`scope-audit.json`).
- 자기 시험 페이지는 0개, 포트 8825 서버 종료를 확인했다. 공유 Chrome은 유지했다(`cleanup.json`). `git diff --check` 종료 코드 0이다. 기존 미추적 `docs/superpowers/`와 `tasks/qa4.md`는 그대로 보존했다.
- 실제 iPhone Safari/PWA, 실제 Bluetooth 게임패드, 메모리 압박, Chrome 프로세스 재시작은 이번 시험 범위가 아니다. 기존 보고서의 재가져오기 직후 정체 경로도 이번에 해결했다고 주장하지 않는다.

QA4 이후 단계는 진행하지 않고 지휘자 검토에 인계한다.
