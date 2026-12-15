# lane-loading — 게임 내부 로딩 측정

**채택한 변경은 작은 저장 파일에도 기존 OPFS 블록 캐시를 적용하는 것이다.** 캐시 대상 하한만 1MiB에서 64KiB로 낮췄다. 실제 게임의 `Save1.rvdata` 읽기가 236회에서 10회로 줄었으며 읽기 시간도 감소했다. 전체 장면 대기시간은 실행 편차가 커 개선을 확정하지 않는다.

64KiB×8 LRU의 보관 버퍼 한도 512KiB는 그대로다. Blob 객체별로 분리하므로 다시 연 저장 파일의 새 스냅샷과 이전 내용을 혼합하지 않는다. 512KiB는 진행 중인 읽기 버퍼·Blob 참조·브라우저 내부 메모리를 포함한 전체 메모리 한도가 아니다. 드물게 한 번만 읽는 작은 파일에서는 블록 선읽기로 읽기량이 늘 수 있다.

## 범위와 환경

- 작업: `tasks/lane-loading.md`, 브랜치 `lane/loading`, 기준 커밋 `27392ca9d85ee6a2c03b65523394328a80e76baa`.
- Windows의 CDP HeadlessChrome 158과 실제 OPFS에 저장한 게임 복제본을 사용했다. 포트는 8802만 사용했다. 별도 브라우저 컨텍스트를 만들고 시험이 끝나면 그 컨텍스트를 닫는다.
- 기존 phase4의 13.880→6.336초는 **새 게임 결정→첫 설명창** 기록이다. 이번의 저장 불러오기→필드 도착과 종료 조건이 달라 직접 비교하지 않는다.
- 원본 묶음은 무압축 ZIP 1,248개 항목, 441,422,259바이트다. 원본 파일과 기존 스크립트의 압축 바이트를 보존한 채 측정용 Ruby 스크립트만 삽입한 복제본을 `local/`에 만들었다. 최종 비교는 같은 `v2/fixture.mkxpz`와 같은 세이브를 사용한다.
- 직접 Chrome 실행은 `spawn EPERM`으로 거절되었다. CDP에서 큰 파일을 업로드하는 대신 전용 로컬 서버에서 브라우저 OPFS로 스트리밍했다. 앱의 가져오기 시간은 측정 범위가 아니다.
- 공유 Chrome의 `--mute-audio` 인자 확인은 권한/실행 옵션 제한으로 불가능했다. 대신 모든 새 시험 컨텍스트에서 오디오 출력 연결을 zero-gain으로 우회했다. 실제 게임 실행에서 음소거 설치와 출력 연결 1개를 확인했다. 디코딩과 오디오 시간 진행은 유지하고 시스템 볼륨은 변경하지 않았다.
- 실제 iPhone/Safari/PWA, 다른 맵 전환, 장시간 안정성은 이번 시험으로 확인하지 않았다. 필드 이동은 같은 맵에서 카드 선택 후 좌표가 이동 완료 상태가 될 때까지다. 무작위 전투 진입은 관찰했으나 전투 없는 이동과 섞어 비교하지 않는다.

## 측정 방법

- 타이틀→필드: 타이틀의 계속하기 결정 입력부터 저장 선택·줄거리 대사 진행을 거쳐 `Scene_Map.post_start`가 반환할 때까지다. 자동 입력의 간격과 대사 진행 시간도 포함한다.
- 저장 로딩 하위 구간: 세이브 결정 입력부터 `Scene_Story_So_Far.post_start` 반환까지다. 타이틀→필드와 중첩되므로 두 값을 합산하지 않는다.
- 필드→기본 메뉴: 필드의 메뉴 항목 결정부터 `$WinState == 4` 프레임까지다.
- 기본 메뉴→능력 메뉴: 결정 입력부터 `Scene_Db_Status.post_start` 반환까지다.
- 장면 메서드 반환은 표시 완료를 보장하지 않는다. 마지막 실행의 `status.png`는 창 테두리만 그려진 중간 화면이었다. 능력 메뉴 내용은 `v2-small-save-3/status.png`에서 확인했다. 따라서 위 종료 조건에 따른 시간을 실제 화면 전체가 완성되는 시간으로 바꾸어 부르지 않는다.
- 필드 이동: 목적지 결정부터 게임 좌표 `(17,17)` 및 `$WinState == 0` 프레임까지다. 카드 선택과 목적지 선택은 이 구간 전에 한다.
- `requests`는 캐시 진입 요청, `actual`은 실제 `Blob.slice().arrayBuffer()` 완료, `sync`는 OPFS 동기 핸들 읽기다. 파일 크기·반환 바이트·호출 수·소요 시간을 별도로 기록한다. 읽기 시간 합계는 화면에서 기다린 경과 시간과 다르다.
- 멈춤 후보는 Ruby `Graphics.update` 완료 시각 사이의 간격 중 50ms 초과다. **실제 화면 정지 시간과 같지 않다.** 네이티브 `Graphics.fadeout/wait`가 내부적으로 그린 프레임은 이 Ruby 래퍼를 통과하지 않는다. 따라서 표에서는 최대 Ruby 업데이트 간격으로 표시한다. JS rAF FPS나 실제 표시 프레임의 최장 정지는 별도로 측정하지 못했다. 경계를 걸친 간격은 전체 길이로 기록하므로 아주 짧은 메뉴 구간보다 길 수 있다.
- `LP_ASSET`은 데이터 읽기/역직렬화, 비트맵 생성, 오디오 재생 호출의 포괄 시간이다. 순수 이미지·오디오 디코딩만 분리한 측정은 아니다. `LP_SPAN`은 Ruby 메서드의 포괄 시간이며 중첩 호출을 합산하면 중복된다.
- Ruby 시각과 브라우저 시각의 9시간 차이를 첫 이벤트에서 고정 보정하고 원본 로그도 남긴다. 각 워커의 기록은 종류별 200,000행으로 제한한다.
- 실행 중인 워커 4개 중 2개는 평가 요청이 시간 초과되어 수집하지 못했다. **이 보고서의 I/O 수치는 수집된 워커 기록**이며, 전체 워커를 빠짐없이 계측했다는 뜻이 아니다. 집계기의 `collection.partial`과 실패 워커 목록을 보존한다. 수집된 동기 읽기는 0건이다.
- `LP_SPAN`의 마지막 시작 시각 컬럼은 원시 Ruby 시각이다. 구간 분석에는 보정한 종료 시각과 duration을 사용하며, 마지막 컬럼을 브라우저 시각으로 취급하지 않는다.

## 전후 결과

아래는 네 구간을 모두 완료한 기준 `v2-baseline-1`과 변경 후 `v2-small-save-3`의 비교다. 시간 단위는 ms이며, 모든 수치는 **전→후** 순서다. 빠른 실행만 고르지 않았으므로 이 쌍의 전체 대기시간은 오히려 길다. 세이브 읽기의 감소가 전체 장면 시간 개선을 보장하지 않는다는 결과다.

| 구간 | 경과 시간 | 캐시 진입 요청 | 실제 읽기 횟수 | 실제 읽기 바이트 | 읽기 시간 합계 | 최대 Ruby 업데이트 간격 | 50ms 초과 간격 수 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 타이틀→필드 | 19,379→24,904 | 848→876 | 283→58 | 3,317,148→3,217,934 | 416.340→84.475 | 7,974→9,894 | 94→94 |
| 저장 로딩 하위 구간 | 9,215→11,647 | 410→408 | 137→26 | 934,124→950,565 | 258.955→48.495 | 7,974→9,894 | 2→2 |
| 필드→기본 메뉴 | 97→159 | 0→0 | 0→0 | 0→0 | 0→0 | 70→103 | 2→2 |
| 기본 메뉴→능력 메뉴 | 1,266→1,792 | 92→96 | 4→5 | 197,632→198,656 | 2.030→11.190 | 199→407 | 2→2 |
| 필드 이동 | 2,208→3,318 | 16→22 | 0→0 | 0→0 | 0→0 | 71→142 | 20→35 |

저장 로딩 하위 구간의 바이트가 조금 늘어난 것도 숨기지 않는다. 해당 구간의 작은 요청을 64KiB 단위로 미리 읽는 영향이다. 타이틀→필드 전체에서는 저장 슬롯 미리 읽기까지 재사용하므로 총 읽기량이 감소했다. 필드 이동은 양쪽 모두 추가 Blob 읽기가 0회여서 I/O 캐시로 줄일 대기가 관찰되지 않았다.

실행 편차와 저장 파일의 반복 결과는 다음과 같다. `Save1.rvdata` 크기는 167,212바이트이며 모든 행은 타이틀→필드 구간의 실제 완료 읽기다.

| 실행 | 타이틀→필드 경과 시간(ms) | Save1 읽기 횟수 | Save1 읽기 바이트 | Save1 읽기 시간 합계(ms) | 상태 |
| --- | ---: | ---: | ---: | ---: | --- |
| v2-baseline-1 | 19,379 | 236 | 453,092 | 359.860 | 전체 완료, 전투 없는 이동 |
| v2-baseline-2 | 26,312 | 236 | 453,092 | 226.585 | 전체 완료, 이동 후 전투 |
| v2-small-save-3 | 24,904 | 10 | 352,854 | 19.195 | 전체 완료, 전투 없는 이동 |
| v2-small-save-4 | 14,532 | 10 | 352,854 | 11.045 | 앞 세 구간 완료, 목적지 선택 실패 |
| v2-small-save-5 | 25,180 | 10 | 352,854 | 60.645 | 전체 완료, 보정된 목적지로 이동 |

`v2-small-save-4`의 앞 세 구간은 추가 관찰로만 사용하며 전체 성공으로 세지 않는다. 빠른 프레임에서 120ms 방향 입력이 두 칸을 움직여 `(18,16)`을 선택했다. 하네스를 30ms 입력 후 관측 좌표를 보정하는 방식으로 바꿨다. `v2-small-save-1/2`는 타이틀 준비 120초 제한을 넘겼고 수집된 완료 I/O도 없었다. 원인을 확정하지 않았으며 성능 비교에서 제외했다. 실패 기록은 모두 보존했다.

마지막 `v2-small-save-5`에서는 목적지 보정 후 `(17,17)` 이동 완료와 필드 화면을 확인했다. 필드 메뉴 51ms, 능력 메뉴 1,411ms, 필드 이동 1,399ms였다. 타이틀→필드 실제 읽기는 58회/3,217,934바이트/124.310ms였다. 페이지 오류·증거 수집 오류·기록 상한 초과는 없었고 자기 컨텍스트와 CDP 연결을 종료했다. 워커 2개의 원시 기록 미수집 한계는 앞선 실행과 같다.

## 대기시간의 구성

기준 `v2-baseline-1`의 저장 처리 `Scene_File#do_load`는 7.962초였다. 내부에는 저장 복원 `read_save_data` 3.658초, 명시적 `Graphics.fadeout(60)` 2.435초와 `Graphics.wait(40)` 1.676초가 있었다. 저장 복원 안에서 `Share#set_start_val(1/2/3)`이 각각 0.997/0.923/0.909초를 사용했다. 이들은 중첩 구간이므로 모두 더하면 중복 계산이다.

`Data/_chaskill.rvdata`, `_scombo.rvdata`, `_tecspark.rvdata`, `_card_compo.rvdata`를 각각 세 번 불러왔다. `_chaskill`의 `load_data`는 합계 516ms, 그 안의 `Marshal.load`는 512ms였다. 파일 읽기만 줄여도 역직렬화와 후처리는 남는다. 반복 초기화 제거는 게임 상태의 의미 검증이 필요해 이번 변경에 포함하지 않았다.

타이틀→필드의 데이터 로드 호출 12개는 770ms, 비트맵 생성 16개는 142ms, SE 호출 2개는 16ms, BGM 호출 1개는 12ms였다. 이 시나리오에서 오디오 호출이 가장 큰 포괄 비용은 아니었다. 별도 스레드의 순수 디코드 비용을 분리한 결과는 아니다.

변경 후 `v2-small-save-3`의 fadeout(60)은 4.035초, wait(40)은 2.103초였다. 같은 프레임 수의 연출에서도 경과 시간이 크게 변한다. 공유 실행 환경과 렌더링 속도에 따른 변동을 분리하지 못했으므로 이 차이를 캐시의 인과 효과로 해석하지 않는다.

## 조사한 후보와 근거

1. **16KiB×32 블록:** 실제 OPFS에서 같은 읽기 순서를 재생했을 때 2,537ms로 기준 64KiB×8의 1,249ms보다 느렸다. 마지막 기준 재실행은 1,052ms여서 실행 순서·워밍 효과도 있다. 채택하지 않는다. 파일 읽기 재생은 게임의 디코딩·스크립트·화면 시간을 재현하지 않는다.
2. **블록 경계 재사용:** 기존 512KiB 보존 한도에서 두 블록을 조합하는 실험을 했다. `cross-auto1`은 타이틀 도달 120초 제한을 넘겨 성능 비교에서 제외했다. 그 실행의 원인은 확정하지 않았다. 배포 코드에 넣지 않는다.
3. **256KiB×2 블록:** 같은 512KiB 보존 한도로 시험했다. 타이틀→필드에서 실제 읽기가 283→273회로 조금 줄었지만 읽기량은 3,317,148→9,080,521바이트로 늘었다. 경과 시간은 19.379→22.399초였고 빨라졌다는 근거가 없어 채택하지 않는다. 무작위 전투가 발생한 마지막 구간은 별도 분류했다.
4. **자산 전체 선적재·번들 재압축/재배치:** 원본은 이미 무압축이고 기존 런타임에는 경로 캐시가 있다. 탐색 실행의 WASM 표시는 589MB였다. 추가 메모리를 크게 쓰는 선적재는 구현하지 않았다.

## 재현 도구와 증거

- `tools/make-loading-fixture.py`: 읽기 전용 원본으로 계측 복제본과 ZIP 바이트 범위·세이브 JSON을 만든다. 모든 출력은 이 작업 폴더의 `local/` 안에 있어야 하며 입력과 출력의 동일 경로·하드링크 충돌을 거부한다.
- `tools/loading-probe.rb`: Ruby 자산·장면·프레임·스크립트 구간 계측. 배포 게임에는 삽입하지 않는다.
- `tools/loading-harness.mjs`, `tools/loading-trace.mjs`: 실행기 계측·시각 보정·출력 음소거 및 기록 집계. 생성 JS의 삽입 위치가 달라지면 실패한다.
- 증거 루트: `local/feedback/lane-loading/`. 게임 자료·세이브·계측 실행기·스크린숏·원시 로그는 커밋하지 않는다.
- 탐색/실패: `baseline-auto1/`, `cross-auto1/`, `browser-replay.json`. 이들은 최종 반복 비교와 구분한다.

실제 실행의 `measure.json`에는 시각·입력·구간·워커 원시 기록·오류·음소거·컨텍스트 종료 상태가 들어 있다. `console.txt`, `runner-log.txt`, `title.png`, `field.png`, `status.png`, `destination.png`, `final.png`도 함께 보존한다. `v2-baseline-1/analysis.json`, `v2-small-save-3/analysis.json`과 `v2-comparison.json`이 위 표의 집계 증거다. 능력 메뉴와 이동 후 필드 화면을 직접 열어 확인했다.

계측 전 실행기 SHA-256은 기준 `cd26832affd4b88d28876b0085e38b6d7d6807ecf1f6e0950d2148f823b1298e`, 변경 후 `a8d69c6f4cda040d5493407565d1de06d49c38144d7d10678489bfc102045735`다. 후보 생성 결과와 실제 빌드 실행기의 해시가 일치했다.

PowerShell에서 다음과 같이 재현한다. 첫 명령은 복제본을 새로 만들 때만 필요하다. 서버는 별도 터미널에서 실행한다. 비교용 이전 실행기는 `local/feedback/lane-loading/baseline-runner.js`에 보존했다. 출력 폴더는 매번 새 이름을 사용한다.

```powershell
python tools/make-loading-fixture.py --output local/feedback/lane-loading/repro/fixture.mkxpz
python tools/serve-loading.py --fixture local/feedback/lane-loading/repro/fixture.mkxpz
node tools/measure-loading.mjs --auto --fixture local/feedback/lane-loading/repro/fixture.mkxpz --baseline --out local/feedback/lane-loading/repro-before
node tools/measure-loading.mjs --auto --fixture local/feedback/lane-loading/repro/fixture.mkxpz --out local/feedback/lane-loading/repro-after
node tools/loading-trace.mjs local/feedback/lane-loading/repro-after/measure.json local/feedback/lane-loading/repro/entries.json
```

`loading-trace.mjs` CLI는 전체 기록을 집계한다. 구간별 집계는 내보낸 `summarizeRange(measure, start, end + 1, entries)`에 `measure.segments`의 시각을 전달한다. `cacheComparisons`는 큰 묶음만 순차 재생한 추정치여서 작은 세이브의 개선 근거로 사용하지 않는다.

## 검증 및 인계

- `npm.cmd test`: 11개 파일, **83개 통과**. `unit-tests-final.txt`.
- `npm.cmd run typecheck`, `npm.cmd run build`: 종료 코드 0. `typecheck-final.txt`, `build-final.txt`. 최종 빌드 실행기 해시는 마지막 실측 실행기와 일치한다.
- `python -m unittest discover -s tools -p test_loading_fixture.py`: **9개 통과**, 종료 코드 0. `python-tests-final.txt`.
- 작은 저장 파일 재사용 시험은 수정 전 48회 읽기로 실패하고 수정 후 3회로 통과했다. 부분 마지막 블록·EOF·다른 스냅샷, 기존 블록 경계·동시 요청·실패 후 재시도·LRU 시험도 통과했다. `small-save-red.txt`, `small-save-green.txt`, `small-save-eof-green.txt`.
- 독립 읽기 전용 코드 검토에서 최종 Critical/Important 문제는 없었다. 측정 자료 식별, 누락 워커 표시, 무작위 전투 분류, 목적지 좌표 보정 지적은 반영했다. 최종 보고서 표와 원시 Save1 기록도 별도로 대조했다(`review-final.txt`). 직접 실행 시험과 검토를 혼동하지 않는다.
- 일부 공유 탭은 시험 전후 관측에서 달라졌다. 도구는 자기 컨텍스트의 탭만 조작하며, 모든 기존 탭의 상태가 그대로였다는 주장은 하지 않는다.
- 게임 자료와 스크린숏은 무시되는 `local/`에만 있다. EXE/DLL 실행, 다른 작업 폴더 파일 수정, 패키지 설치, push, 배포는 하지 않았다. 작업 중 외부에서 수정된 `AGENTS.md`와 제공된 미추적 `tasks/lane-loading.md`는 이 변경의 커밋 대상에서 제외한다.
- 8802 전용 서버를 종료했다. 다음 검토 대상은 iPhone Safari 실측과 반복 초기화의 의미 보존 가능성이며, 다음 단계 구현은 시작하지 않는다.

**커밋은 파일시스템 권한으로 막혔다.** 요청에 따라 아래 파일들을 `git add`하려 했으나 종료 코드 1과 다음 오류를 받았다. Git 메타데이터가 이 작업 폴더 밖의 읽기 전용 경로에 있다. 스테이징과 커밋은 수행되지 않았으며 권한 우회·push·배포는 하지 않았다. 코드·보고서·증거는 작업 폴더에 그대로 남겼다.

```text
fatal: Unable to create 'D:/격신프리저2/rpg-web/.git/worktrees/rpg-web-lane2/index.lock': Permission denied
```

지휘자는 쓰기 권한이 있는 환경에서 아래 명령으로 이 단계만 커밋할 수 있다. `AGENTS.md`와 `tasks/lane-loading.md`는 포함하지 않는다. 계정 이메일은 `holy226@users.noreply.github.com`으로 확인했다.

```powershell
git add -- PROGRESS.md REPORT-lane-loading.md app/scripts/build.mjs app/scripts/opfs-read-cache.mjs app/scripts/opfs-read-cache.test.mjs app/scripts/loading-harness.test.mjs app/scripts/loading-trace.test.mjs docs/superpowers/plans/2026-12-15-lane-loading.md tools/loading-harness.mjs tools/loading-probe.rb tools/loading-trace.mjs tools/make-loading-fixture.py tools/measure-loading.mjs tools/serve-loading.py tools/test_loading_fixture.py
git diff --cached --stat
git commit -m "Improve small save OPFS read reuse and add loading measurements" -m "Co-Authored-By: Codex <noreply@openai.com>"
```
