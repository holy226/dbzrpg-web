# 레인 성능 보고서

2026-12-15 · 작업 브랜치 `lane/perf` · 시험 포트 8814.

진단 FPS·프레임 시간, 저성능 시 다음 실행용 기본 화질 제안, 제한된 초기화 데이터 캐시를 적용했다. 화질을 보존하면서 렌더링 FPS가 개선됐다는 결과는 얻지 못했다. 최종 고화질 배율은 화면/텍스처/아틀라스 **2/2/2로 유지**했다.

## 적용한 동작

- 새 `patches/performance.rb`가 Ruby `Graphics.update` 완료 간격을 약 2초마다 집계한다. 일시정지 → 진단에서 FPS와 평균 ms/프레임을 표시한다. 일시정지 중에는 마지막 값을 유지한다. 브라우저 rAF 주사율이나 GPU 처리 시간은 아니다. 네이티브 transition 내부 프레임도 제외된다.
- 연속 유효 구간 20초 이상, 18 FPS 미만인 `Scene_Map`/`Scene_Db_Battle`에서 “글자 화질을 기본으로 낮출까요?”를 표시한다. 빠른 구간·다른 장면·장면 객체 교체·긴 공백·일시정지·화면 숨김은 누적을 끊는다. 초기 로딩 중 표본은 만들지 않는다. 단, 같은 Scene_Map에서 실행되는 게임 내부 연출은 일반 맵과 구별하지 않는다.
- 거절하면 이번 실행에서 다시 제안하지 않는다. 수락하면 기존 `text-quality` 설정에 `basic`을 저장한다. **실행 중 해상도는 바꾸지 않으며 다음 실행부터 적용**한다. 저장 실패 때는 오류를 표시하고 재시도를 허용한다.
- 상세 Bitmap 계측은 제품에서 `PROFILE = false`다. 일반 실행에는 프레임 시각·횟수 집계, 2초당 한 줄과 장면/공백 경계 로그만 추가한다. 모든 Bitmap 메서드를 제품에서 감싸지 않는다.

## 렌더링 비교

같은 원본 묶음·Noto 서브셋·그림자 끔·1280×960 캔버스로 새 Chrome context를 만들었다. 타이틀, 신규 게임 첫 대사, 기존 Save1을 정상 로더로 복원한 뒤 기존 연습 이벤트 9035에 **강제로 진입한 전투 명령 선택 대기 화면**을 관찰했다. 공격 이펙트나 일반 조우 전투의 결과는 아니다.

각 장면의 새 2초 구간 네 개를 받고 첫 구간을 버린 뒤 나머지 세 구간의 업데이트 수/경과 시간으로 계산했다. 프레임 시간은 같은 구간의 경과 시간/업데이트 수다. 아래는 각 설정 **1회 실행**이며 공유 GPU 부하를 통제하지 못했다. 과거 phase7/8 수치와 직접 비교하거나 기기 성능으로 일반화하지 않는다.

| 화면 | 기준 2/2/2 FPS · ms | 텍스처 1배 실험 2/1/2 FPS · ms |
|---|---:|---:|
| 타이틀 | 5.280 · 189.38 | 7.579 · 131.94 |
| 첫 대사 | 4.860 · 205.77 | 8.223 · 121.62 |
| 전투 명령 선택 | 4.465 · 223.96 | 7.471 · 133.85 |

**텍스처 1배는 미채택이다.** 엔진 `bitmap.cpp:1113`은 이 설정으로 새 Bitmap의 hires 크기도 정한다. 실제 대사 캡처에서도 글자의 해상도가 낮아졌다. 이 표의 실험 수치를 최종 제품의 개선 수치로 제시하지 않는다. 아틀라스 1배/텍스처 2배 후보는 실행기 초기화 후 150초 타이틀 대기 시간 초과로 끝나 유효 수치가 없다. 이 실행 중 빌드도 재생성되어 시험 환경이 고정되지 않았다. 원인은 확정하지 못했고 설정을 유지했다.

| 기준 2/2/2에서 관측한 연산 | 횟수 | Ruby 호출 구간 합계 | 업데이트당 |
|---|---:|---:|---:|
| 대사 `draw_text` | 29 | 약 5ms | 약 0.17ms |
| 전투 `blt` | 784 | 약 47ms | 약 1.68ms, 28회 |
| 전투 `clear` | 112 | 약 1ms | 약 0.04ms, 4회 |
| 전투 `fill_rect` | 28 | 약 1ms | 약 0.04ms, 1회 |

텍스처 1배 전투에서도 `blt`는 업데이트당 28회·약 1.69ms였다. 따라서 이 호출 구간 합계만으로 전체 134~224ms 업데이트 간격의 원인을 설명할 수 없다. 네이티브 렌더링·GPU 대기·스케줄링을 추가 분리하지 않았으므로 특정 연산이 주 병목이라고 단정하지 않는다. `Time.now`의 대략 1ms 해상도, 비동기 GPU 작업, 계측 자체의 비용도 포함한다. 초기 Bitmap 생성과 `stretch_blt`·`clear_rect` 등도 계측했지만 해당 연산이 없는 안정 구간을 0비용으로 일반화하지 않았다.

실측 증거는 모두 `local/feedback/lane-perf/` 아래에 있다.

- 기준: `baseline-4/measure.json`, `runner-stream.txt`, `Scene_Title.png`, `Scene_Map.png`, `Scene_Db_Battle.png`.
- 텍스처 후보: `texture1-1/`의 같은 파일. 두 대사 캡처를 직접 열어 비교했다.
- 미완료 아틀라스 후보: `atlas1-1/measure.json`, `failure.png`; context와 CDP 연결 종료 기록 포함.
- 재집계: `summary.json`, `tools/summarize-perf.mjs`. 설정·입력 해시·CRC 및 원본 불변 검사: `B2.json`, `T1.json`, `A1.json`.

## 로딩 캐시 검토와 적용

레인2의 미커밋 `patches/data_cache.rb`와 계약 시험을 가져왔다. `_chaskill`, `_scombo`, `_tecspark`, `_card_compo` 네 정확한 경로만 보관한다. `_chaskill`은 이름 문자열이 출력의 `gsub!`로 수정될 수 있어 배열·문자열 그래프를 매번 복사한다. 나머지 세 테이블은 기존 사용처 조사 범위에서 원본 수정 경로를 찾지 못해 공유한다. 일반 저장/맵 파일, 복수 인수, 블록, 예상 밖 사용자 객체는 원래 로더로 우회하고 실패 결과는 보관하지 않는다. 초기화 호출과 게임 로직은 생략하지 않았다.

원본 loader와 문자열 출력 경로 및 레인2의 정적 조사·반복 실행 결과를 검토했다. 아래 표는 **레인2 기존 실측의 재집계**이며 이번 레인의 신규 전후 실측이 아니다. 복사한 `loading-source-check.json`의 완료 실행 여섯 개에서 직접 계산했다.

| 저장 복원 함수 | 기준 3회 ms | 캐시 3회 ms | 중앙값 |
|---|---|---|---|
| `read_save_data` | 1619 / 1596 / 1761 | 1411 / 1501 / 1685 | 1619 → 1501, 약 −7.3% |

자료 구조 수정 가능성·공유의 한계는 `loading-source-audit.md`에 보존했다. 이 레인의 실제 엔진에서도 수정 격리·순환/공유 참조·인코딩·실패 재시도·우회·private 가시성 등의 계약 **19개가 통과**했다(`texture1-1/runner-stream.txt`의 `[LP_CACHE_TEST]`). 같은 실행의 강제 전투 진입 전 `read_save_data`는 약 2448ms였으며 공유 부하·Hires·계측 조건이 달라 위 표와 비교하지 않는다. 장시간 플레이와 모든 전투 분기의 불변성까지 증명한 것은 아니다.

브라우저 신규 묶음과 Python CLI 생성 양쪽에 파일·preload를 등록했다. 기존 묶음 자동 이전에도 포함해 새 앱이 기존 묶음을 다시 쓸 수 있게 했다. 같은 프로필이라도 패치 누락/본문 변경을 검사하며, 이미 일치하면 재쓰기를 생략한다. 게임 본문·저장 식별자는 유지하고 쓰기/CRC 실패 시 기존 active를 유지하는 시험을 통과했다.

**번들 이전 필요. `DISPLAY_PROFILE = 'noto-h2-v2'`는 올리지 않았다.** 통합 시 지휘자가 프로필을 올려야 한다. 앱만 전달하고 번들 속 Ruby 파일이 그대로인 상태로 배포하지 않아야 한다.

## 최종 검증과 실패 기록

- `npm.cmd --prefix app test`: **19파일 138개 통과**, `unit-final.txt`.
- `npm.cmd --prefix app run typecheck`, `npm.cmd --prefix app run build`: 종료 코드 0, `typecheck-final.txt`, `build-final.txt`.
- `python -m unittest discover -s tools -p 'test_*.py'`: **24개 통과**, `python-tests.txt`.
- 게임 자료 없는 최소 묶음으로 최종 제품 Ruby preload를 실제 mkxp-z에서 실행했다. 원래 Graphics.update 전달, 60회/2000ms 출력, 같은 클래스의 장면 객체 교체와 긴 공백 reset, 상세 계측 꺼짐을 검사했다. 실제 진단 UI·거절 후 재제안 억제·새 실행에서 수락·IndexedDB 저장·현재 캔버스 1280×960 유지도 자동 검사했다. `runtime-contract/result.json`은 `passed`, 페이지 예외 0, 자기 context/연결 종료를 기록한다. `diagnostics.png`를 직접 열어 한국어와 FPS/ms 표시를 확인했다. 여기의 15 FPS는 **합성 로그로 검증한 UI 값**이며 게임 실측이 아니다.
- 저성능 누적과 짧은 장면 전환은 실패→통과 회귀시험을 보존했다(`red.txt`, `bundle-red.txt`, `reset-red.txt`, `reset-green.txt`). 중간 추가 시험의 괄호 문법 오류도 고쳐 최종 전체 시험을 다시 통과했다.
- 초기 시험 실패는 숨기지 않았다. `baseline-1` 서버 연결 실패, `baseline-2` 시험 묶음의 Galmuri 별칭 누락, `baseline-3` FS 보조 함수 차이로 전투 주입 실패를 보존했다. 입력 누락에 대한 수동 보완은 기준 실행에 한정했고 이후 하네스의 입력 유지 시간을 늘렸다. 기준/후보 모두 장면이 준비된 뒤의 구간만 표에 썼다. 기준 실행은 한국어 UI 인코딩 수정 전 빌드이며 최종 UI 검증은 별도 최소 묶음 시험을 사용했다.
- 읽기 전용 독립 코드 검토에서 Critical/Important 결함이 발견되지 않았다(`review.md`). 시험 실행과 검토를 구별한다.

재현은 작업 폴더 루트에서 `python tools/make-perf-fixture.py B2 --no-cache`, `python tools/make-perf-fixture.py T1 --texture 1`, `python tools/serve-perf.py` 후 `node tools/measure-perf.mjs B2 <새-결과명>` 등을 실행한다. 게임 자료 없는 시험은 `python tools/make-perf-contract.py` 후 `node tools/test-perf-runtime.mjs <새-결과명>`이다. 기존 증거를 덮어쓰지 않는다. **실측 중에는 빌드를 다시 실행하지 않는다.** 최소 묶음 시험과 게임 실측은 순차 실행한다.

공유 Windows HeadlessChrome 158.0.8127.108을 사용했고 각 시험 문서의 오디오 출력은 zero-gain으로 차단하면서 디코딩·재생 시계는 유지했다. 시스템 음량을 바꾸지 않았다. 실제 iPhone Safari/PWA·오프라인 재실행·장시간 메모리 압박·Bluetooth 게임패드는 이번 검증 범위 밖이다. 게임 Windows 실행 파일/DLL 실행, 설치, 다른 작업 폴더 수정, push·배포·계정/결제 작업은 하지 않았다. 게임 자료와 캡처는 `local/`에만 있고 Git 추적 대상이 없으며 빌드 산출물도 무시됨을 확인했다.

Git 메타데이터 쓰기 권한 때문에 스테이징·커밋하지 못했다. 명시한 제품/시험/보고서 파일만 `git add`했지만 `D:/격신프리저2/rpg-web/.git/worktrees/rpg-web-l9/index.lock: Permission denied`로 실패했다(`local/feedback/lane-perf/git-add.txt`). 제공된 `tasks/lane-perf.md`는 추가 대상에서 제외했다. 권한 우회는 하지 않았고 변경과 증거를 그대로 남긴다. 지휘자가 검토 후 커밋할 때 이메일 `holy226@users.noreply.github.com`과 `Co-Authored-By: Codex <noreply@openai.com>`을 사용해야 한다. 이 단계에서 멈추며 다음 단계는 진행하지 않는다.

8814 시험 서버도 종료했다(`local/feedback/lane-perf/server-stopped.txt`).
