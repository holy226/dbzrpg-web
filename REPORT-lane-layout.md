# 레인 4 — 화면 크기·패드 배치 보고서

작업 브랜치: `lane/layout` · 시작 커밋: `27392ca` · 작업일: 2026-12-15

## 변경 결과

가로 배치의 고정 384px 패드 예약을 없앴다. 좌우 조작부는 가용 공간에 맞춰 크기를 정하고, 게임은 그 사이에서 가능한 최대 4:3 크기를 사용한다. 세로 게임은 기존처럼 폭 전체를 유지하며 패드는 아래 남는 높이에 맞춰 크기를 조절한다. 어깨 버튼·십자/동작 버튼·시스템 버튼의 세 줄을 분리했다.

상단 흐림 영역인 안전 영역+44px는 보존했다. 게임 최대 높이를 계산할 때에도 세로44px를 빼도록 높이 예산을 맞췄다. `controls.ts`와 게임 입력 매핑은 변경하지 않았다.

안전 영역0에서 실제 게임의 측정값은 다음과 같다. 소수점은 화면 CSS px 기준이다.

| 화면 | 수정 전 게임 | 수정 후 게임 |
|---|---:|---:|
| 390×844 | 390×292.5 | 390×292.5 |
| 430×932 | 430×322.5 | 430×322.5 |
| 375×667 | 375×281.25 | 375×281.25 |
| 844×390 | 460×345 | 520×390 |
| 932×430 | 548×411 | 573.33×429.98 |
| 667×375 | 283×212.25 | 387×290.25 |

844×390에서 좌우47px·아래21px 안전 영역을 모의 적용했을 때는 366×274.5에서 470×352.5로 커졌다. 세로 위47px·아래34px 조건에서도 게임 상단91px와 화면 폭을 유지했다.

작은 가로 화면의 절충: 667×375에서 높이 전체를 쓰는 게임은500×375이며 양옆에는83.5px씩만 남는다. 십자키 세 칸과 조작 공간을 확보하고 게임 글자를 가리지 않도록, 가상 패드 사용 중에는387×290.25로 제한했다. 이 경우에도 이전보다 게임 폭이 약36.7% 커진다. 투명 패드가 게임 글자를 덮는 방식은 사용하지 않았다.

모의 표준 게임패드 연결 시 입력용 가상 패드를 숨기고, 가로844×390은520×390, 667×375는500×375로 확대된다. 연결 해제 시 가상 패드와 배치가 복원된다. 기존 저장 관리·소리 버튼은 남겨 두었다.

## 검증과 증거

- 기존 단위 시험: 9개 파일, 64개 통과. 형 검사 통과. Node의 기존 localStorage ExperimentalWarning은 남아 있다.
- 레이아웃 회귀 시험: 기본 여섯 크기, 원본/모의 안전 영역, 물리 패드 연결·해제, 같은 페이지 회전을 포함한다. 수정 전42상태 중18상태 실패를 기록했다. 독립 검토에서 375×548의 짧은 세로 화면을 추가해 최종45상태 모두 통과했다.
- 실패 재현: 375×667에서 R2/R1과 X, B와 START 버튼 겹침. 가로 여섯 조건에서 게임 크기 하한 미달.
- 검사항목: 4:3, 세로 폭 전체, 가로 크기 하한, 안전 영역+44px, 게임과 버튼/십자 전체 영역의 겹침0, 버튼 간 겹침0, 설명 글자 잘림 없음, 문서 스크롤 없음, 패드 연결·해제 및 회전 후 복원.
- 실제 제공 `.mkxpz`를 OPFS로 가져와 타이틀과 새 게임 설명창을 실행했다. 작은 가로 화면의 대사창과 버튼이 겹치지 않는 화면을 직접 확인했다. 최종 오류 안내는 비어 있었다.
- 독립 검토가 발견한 375×548의 버튼6쌍 겹침은 별도 시험에서 연결 전/해제 후2상태 실패로 재현했다. 패드 높이248px 이하에서 행간을 줄여 최소40px 버튼을 유지했고 최종45상태에 포함해 통과했다. 실행 선행조건 문서화 지적도 아래 명령에 반영했다.

증거는 모두 `local/feedback/lane-layout/`에 있으며 저장소에는 넣지 않는다.

| 증거 | 경로 |
|---|---|
| 수정 전 원래 빌드의 실제 게임 화면 | `before-game/390x844.png`, `before-game/667x375.png` 등 여섯 크기 |
| 같은 게임 실행에서 기준 커밋 CSS로 비교한 전 화면 | `compare-game/*.png`, `compare-game/verification.json` |
| 수정 후 실제 게임 화면·대사 | `after-game/*.png`, `after-game/verification.json`, `after-game/runner-log.txt` |
| 합성 격자 전42상태/후45상태 | `before/results.json`, `after/results.json`, 각 폴더의 PNG |
| 실패→통과 로그 | `layout-red.txt`, `layout-green.txt` |
| 독립 검토·짧은 화면 실패 재현 | `review.md`, `short-red/results.json`, `short-red.txt` |
| 단위 시험·형 검사·빌드 | `unit-tests.txt`, `typecheck.txt`, `build.txt` |
| 실제 게임 재현 스크립트 | `game-check.cjs`, `game-compare.txt` |

합성 격자는 실제 앱의 DOM/CSS와 Gamepad polling을 사용하되 게임 실행을 대신하지 않는다. SE 크기의 모의 안전 영역은 경계 시험을 위한 `stress-safe`이며 실제 SE에 노치가 있다는 뜻이 아니다. 물리 패드 모드의 저장/소리 버튼과 게임 간 겹침은 기존 최대화 동작을 보존하기 위해 정보로 별도 기록하며, 입력용 패드의 겹침0 검사와 구분한다.

## 재실행

이 환경의 PowerShell에서는 `npm.ps1` 대신 `npm.cmd`를 사용한다. 패키지를 새로 설치하지 않는다.

```powershell
Set-Location 'D:/격신프리저2/rpg-web-lane4/app'
npm.cmd test
npm.cmd run typecheck
npm.cmd run build

# 별도 터미널: 이 레인의 로컬 서버
Set-Location 'D:/격신프리저2/rpg-web-lane4'
$env:PORT='8804'
python tools/serve-phase2.py

# 시험 터미널: 공용 CDP 안에 새 context만 사용하고 종료한다.
Set-Location 'D:/격신프리저2/rpg-web-lane4/app'
$env:NODE_PATH='D:/격신프리저2/rpg-web/node_modules'
$env:HARNESS_CDP_URL='http://127.0.0.1:9222'
npm.cmd run test:layout
```

`--baseline`은 결함을 기록해 비교하는 용도이므로 종료 코드0이다. 정상 회귀 실행은 실패 시 종료 코드1이다. 실제 게임 시험은 `node local/feedback/lane-layout/game-check.cjs compare`이며, 읽기 전용 원본 번들을 사용한다.

## 제약과 남은 확인

Chrome158의 Windows 모바일 크기 모의 시험이다. 실제 iPhone Safari/PWA의 주소창·노치·터치 도달성·홈바 제스처 및 Bluetooth8BitDo 연결은 확인하지 않았다. 이를 실기기 성공으로 주장하지 않는다.

별도 Chrome 실행은 환경의 `spawn EPERM` 제한으로 실패했다. 대신 허용된 공용 CDP의 새 컨텍스트에서 `DOM.setFileInputFiles`로 원본 번들을 읽었다. 초기 장면 검출 시험 한 차례는 타이틀 메뉴 대기 시간 초과로 끝났다. 실패 기록은 `scene-detector-timeout.json/.png`에 보존했고, 소개 화면의 결정 입력 후 장면을 판별하도록 재현 스크립트를 수정했다.

게임 EXE/DLL 실행, npm install, 다른 작업 폴더의 파일 수정, push, 배포는 하지 않았다. 작업 중 외부에서 추가된 `AGENTS.md`의 시험 소리 끄기 지침을 확인하고 이번 시험 앱의 음소거를 적용했다. 공용 Chrome의 실행 옵션이나 시스템 소리는 변경하지 않았다.

게임 자료·실행 화면은 `local/`에만 있으며 커밋 대상은 코드·시험·한국어 문서뿐이다. 기존 미추적 `tasks/lane-layout.md`와 외부의 `AGENTS.md` 변경은 커밋에 포함하지 않고 남긴다. 이 레인 단계에서 멈추고 지휘자의 검토를 기다린다.

## 커밋 제한 — 지휘자 후속 작업

구현·검증·문서 작성 후 지정 파일만 `git add`하려 했지만 다음 오류로 실패했다. 따라서 **스테이징과 커밋은 완료하지 못했다**.

```text
fatal: Unable to create 'D:/격신프리저2/rpg-web/.git/worktrees/rpg-web-lane4/index.lock': Permission denied
```

현재 허용된 쓰기 경로는 이 레인 폴더이며, Git 메타데이터는 본 저장소의 `.git/worktrees/` 아래에 있다. 권한 제한을 우회하거나 다른 폴더의 파일을 수정하지 않았다. 마지막 `git ls-files local` 결과는 비어 있었고 `local/` 증거와 `app/dist/`의 ignore를 확인했다. 지휘자가 정상 Git 권한을 가진 환경에서 다음 명령으로 이 레인 변경만 커밋할 수 있다.

```powershell
Set-Location 'D:/격신프리저2/rpg-web-lane4'
git add -- PROGRESS.md REPORT-lane-layout.md app/package.json app/src/style.css app/src/flippad.css tools/test-lane-layout.mjs docs/superpowers/plans/2026-12-15-lane-layout.md
git -c user.email=holy226@users.noreply.github.com commit -m "Improve responsive game and virtual pad layout" -m "Co-Authored-By: Codex <noreply@openai.com>"
```
