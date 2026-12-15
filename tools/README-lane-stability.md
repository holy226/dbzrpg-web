# 레인 3 안정성 하네스 실행 안내

`stability-harness.mjs`는 실제 게임을 조작하며 화면·저장 파일·메모리 표본·오류를 기록한다. `stability-analyze.mjs`는 기록에서 전체 실행과 각 soak 구간을 분리해 `PASS`, `REVIEW`, `FAIL`을 출력한다. 두 도구는 저장소 루트에서 실행한다.

## 실행 전에 준비할 것

- 이 레인의 작업 폴더는 `D:/격신프리저2/rpg-web-lane3`, 서버 포트는 **8803**이다. 다른 레인의 포트·탭·파일은 변경하지 않는다.
- 기존 Node.js, Python, Chrome, `playwright-core`와 앱 패키지를 사용한다. **`npm install`을 실행하지 않는다.** 패키지를 찾지 못하면 이미 설치된 패키지 위치를 확인한다.
- 게임 묶음 기본 경로는 `D:/격신프리저2/rpg-web/local/runner/aeth/aetherion.mkxpz`다. 다른 폴더의 묶음은 읽기 전용으로 사용한다. 직접 준비한 묶음을 쓸 때는 이 작업 폴더의 `local/` 아래에 두고 `STABILITY_BUNDLE`을 지정한다.
- 이번 레인의 시작 세이브 ZIP은 `local/feedback/lane-stability/seed-saves.zip`이다. 사용자 게임 안 저장을 직접 만드는 경우 이 ZIP은 필요 없다. 정상 clone에는 게임 묶음·세이브가 포함되지 않으므로 사용할 파일을 별도로 준비한다.
- 실제 게임 세이브의 OPFS 상대 경로 예시는 `saves/mkxp-z/mkxp-z/mkxp-z/Saves/DBZRPG-KO-Web-v1-/Save1.rvdata`이고 설정은 같은 폴더의 `WebSettings.ini`다. `saves` 명령으로 현재 경로·크기·SHA-256을 확인한다.
- 게임 원본, 추출 자료, 묶음, 세이브 ZIP, 게임 스크린숏과 실행 증거는 모두 `local/`에 둔다. **게임 자료를 커밋하거나 배포물에 넣지 않는다.** Game.exe/DLL 실행, push·배포도 하지 않는다.
- 시험 Chrome은 `--mute-audio`로 실행해야 한다. 직접 실행 분기에는 이를 명시했다. 공유 CDP의 명령줄 조회는 `--enable-automation`이 없으면 거절될 수 있으므로 연결됐다는 이유만으로 음소거 인자를 확인했다고 쓰지 않는다. 이번 실행에서는 AudioContext의 무음 출력 `setSinkId({type:'none'})`도 사용했다. 오디오 상태 시험과 실제 청음은 구분한다.

실행 전 입력 경로를 확인한다. 아래 명령은 파일을 변경하지 않는다.

```powershell
Set-Location -LiteralPath 'D:/격신프리저2/rpg-web-lane3'
Test-Path -LiteralPath 'D:/격신프리저2/rpg-web/local/runner/aeth/aetherion.mkxpz'
Test-Path -LiteralPath 'local/feedback/lane-stability/seed-saves.zip'
```

## 앱 빌드와 서버

서버용 터미널에서 빌드한 뒤 서버를 유지한다. 이미 같은 레인의 서버가 떠 있다면 중복 실행하지 않는다.

```powershell
Set-Location -LiteralPath 'D:/격신프리저2/rpg-web-lane3'
Push-Location app
npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw '앱 빌드 실패' }
Pop-Location
$env:PORT = '8803'
python tools/serve-phase2.py
```

주소는 `http://127.0.0.1:8803/dbzrpg/`다. `serve-phase2.py`는 이 작업 폴더의 `app/dist`를 제공한다. 개발 서버는 OPFS 읽기 캐시 등 빌드 후처리를 적용하지 않으므로 안정성 시험에는 이 빌드 서버를 사용한다.

## 하네스 환경변수

| 변수 | 기본값 또는 의미 |
| --- | --- |
| `STABILITY_PACKAGE` | `../rpg-web/package.json`을 기준으로 기존 `playwright-core`를 찾는다. 다른 배치에서는 사용할 `package.json`의 **절대 경로**를 지정한다. |
| `STABILITY_URL` | `http://127.0.0.1:8803/dbzrpg/` |
| `STABILITY_BUNDLE` | 위에 적은 기존 `aetherion.mkxpz` 경로 |
| `STABILITY_OUT` | `local/feedback/lane-stability/run1`. 시험마다 새 하위 폴더를 지정한다. |
| `STABILITY_PROFILE` | `local/chrome-lane-stability`. 전용 Chrome 실행의 사용자 프로필이다. CDP 모드에서는 저장 프로필로 사용하지 않는다. |
| `HARNESS_CDP_URL` | 지정하면 기존 Chrome에 접속한다. 이 환경의 공유 주소는 `http://127.0.0.1:9222`다. 생략하면 전용 Chrome 직접 실행을 시도한다. |

`STABILITY_OUT`과 `STABILITY_PROFILE`은 작업 폴더 `local/`의 하위 디렉터리여야 한다. 동일 출력 폴더를 재사용하면 JSONL이 이어 붙고 일부 파일이 덮어써지므로 별도 실행 기록이 섞인다.

하네스용 다른 터미널에서 다음처럼 시작한다.

```powershell
Set-Location -LiteralPath 'D:/격신프리저2/rpg-web-lane3'
$runName = Get-Date -Format 'yyyyMMdd-HHmmss'
$env:STABILITY_PACKAGE = (Resolve-Path -LiteralPath '../rpg-web/package.json').Path
$env:HARNESS_CDP_URL = 'http://127.0.0.1:9222'
$env:STABILITY_URL = 'http://127.0.0.1:8803/dbzrpg/'
$env:STABILITY_BUNDLE = 'D:/격신프리저2/rpg-web/local/runner/aeth/aetherion.mkxpz'
$env:STABILITY_OUT = "local/feedback/lane-stability/$runName"
$env:STABILITY_PROFILE = "local/chrome-lane-stability-$runName"
node tools/stability-harness.mjs
```

일반 clone에서 루트 `node_modules`에 `playwright-core`가 이미 준비되어 있다면 다음처럼 자체 `package.json`을 지정할 수 있다. 폴더 이름이 `rpg-web`일 필요는 없다.

```powershell
$env:STABILITY_PACKAGE = (Resolve-Path -LiteralPath './package.json').Path
```

CDP 모드는 **새 context와 새 페이지**를 만든다. 다른 탭은 조작하지 않고 종료할 때 자신이 만든 context만 닫으며 공유 Chrome 프로세스는 남긴다. 새 context의 저장소는 다른 context와 분리되므로 매 실행에 게임 가져오기와 필요한 세이브 복원을 준비한다.

큰 묶음은 CDP의 `DOM.setFileInputFiles`로 `#bundle`에 연결한다. 따라서 공유 CDP에서도 441MB 묶음을 가져오는 경로가 있다. 파일 경로는 **Chrome이 실행 중인 컴퓨터에서 읽을 수 있어야** 한다. 전용 실행 분기는 Playwright `setInputFiles`를 사용한다.

## JSON 명령 보내기

`READY <출력 경로>`를 기다린 뒤 표준 입력에 JSON 객체를 **한 줄에 하나씩** 보낸다. 완료하면 `DONE`, 오류가 나면 `ERROR`가 출력된다. `quit` 한 줄은 종료 명령이다. 입력 EOF도 종료한다. 종료 시 마지막 표본 수집을 시도하고 `summary.json`을 기록한다. 이미 수집 중이면 마지막 표본은 생략될 수 있으므로 실제 기록의 시간 범위를 확인한다.

첫 실행 예시는 다음과 같다. 각 줄이 끝난 뒤 다음 명령을 보낸다.

```json
{"import":true}
{"start":true,"startWait":1000}
{"ready":true,"shot":"title-ready"}
{"sample":"before-play"}
```

기존 세이브 ZIP으로 시작하려면 `import` 이후, `start` 전에 다음 두 줄을 실행한다.

```json
{"restore":"local/feedback/lane-stability/seed-saves.zip"}
{"reload":true,"saves":"seed-restored"}
```

`ready`는 현재 실행의 진단에 `Found display driver`가 나타난 뒤 5초를 더 기다린다. `[이전 실행]` 로그는 제외한다. 타이틀·필드·전투 준비 완료를 보장하지 않는다. 기본 대기는 180초이며 짧은 실패 회귀 시험에서는 `readyTimeout`(ms)을 지정할 수 있다. `shot`으로 실제 장면을 확인하고 타이틀 메뉴에서 불러오거나 새 게임을 진행한 뒤 soak를 시작한다. 화면 상태가 다르면 고정 입력 시퀀스가 다른 동작을 할 수 있다.

| 명령 예시 | 동작 |
| --- | --- |
| `{"key":"z","hold":200,"wait":500}` | 캔버스에 포커스 후 키 누름·해제. `hold`, `wait`는 밀리초이며 기본 120/500이다. |
| `{"repeat":5,"keyRepeat":"z","hold":100,"interval":500}` | 같은 키를 5회 누른다. 기본 키 `z`, 기본 누름/대기 100/500ms다. |
| `{"down":["ArrowRight"]}` / `{"up":["ArrowRight"]}` | 키를 유지하거나 해제한다. 유지 키는 후속 명령에서 해제한다. |
| `{"tap":"#pause"}` / `{"tap":"#resume"}` | 저장 관리 창 또는 게임 계속 버튼을 탭한다. |
| `{"wait":10000}` | 10초 기다린다. |
| `{"visibility":true}` | `document.hidden`과 `visibilityState`를 바꾸고 이벤트를 보낸 뒤 400ms 후 복귀 이벤트와 계속 버튼을 실행한다. |
| `{"audio":true}` | 소리 버튼을 누르고 300ms 뒤 다시 누른다. 실제 청음 결과는 별도로 확인한다. |
| `{"saves":"before-reload"}` | OPFS의 `saves/` 파일별 경로·크기·SHA-256을 `<출력>/before-reload.json`에 기록한다. |
| `{"backup":"before-reload"}` | 관리 창에서 세이브를 내보내 `<출력>/before-reload.zip`에 보관하고 계속한다. 게임 안 저장을 먼저 해야 한다. |
| `{"restore":"local/feedback/lane-stability/seed-saves.zip"}` | ZIP을 가져와 복원 완료 표시를 기다린다. 이어서 `reload`해야 한다. |
| `{"reload":true}` | 같은 context에서 새 문서 ID로 실제 새로고침을 확인하고 시작 버튼을 기다린다. 게임 시작은 별도 명령이다. |
| `{"reopen":true}` | 같은 context에서 `about:blank`를 거쳐 앱 주소를 다시 연다. Chrome 프로세스 재시작은 아니다. |
| `{"restart":true}` | 전용 실행에서 context를 닫고 같은 프로필로 다시 실행하는 분기다. 공유 CDP에서는 거부한다. 이 환경에서 실제 프로세스 재시작은 미검증이다. |
| `{"shot":"field"}` / `{"sample":"field"}` | 전체 페이지 PNG를 남기거나 즉시 메트릭을 수집한다. |
| `{"eval":"document.querySelector('#runner-phase').textContent"}` | 자신의 시험 페이지에서 JavaScript 문자열 표현식을 평가하고 `EVAL`로 결과를 출력한다. 함수는 `(() => { return 1; })()`처럼 직접 호출해야 한다. 결과 자체는 JSONL에 따로 저장하지 않는다. |
| `{"sequence":[{"key":"x"},{"shot":"menu"}]}` | 명령 배열을 차례로 실행한다. |

한 객체에 여러 동작을 넣으면 하네스 코드의 고정 순서로 실행되며 JSON 키 순서를 따르지 않는다. 복잡한 절차는 `sequence`나 여러 줄로 나누는 편이 명확하다. `label` 같은 추가 필드는 요청 기록에는 남지만 별도 동작을 만들지 않는다. `shot`, `saves`, `backup`의 이름에는 `../`나 절대 경로를 넣지 않고 단순 파일 이름만 사용한다.

시작 명령을 UTF-8 JSON 배열 파일로 준비해 첫 인자로 넘길 수도 있다.

```powershell
node tools/stability-harness.mjs local/feedback/lane-stability/init-commands.json
```

배열 실행이 끝나면 표준 입력 명령을 계속 기다린다. 처음부터 입력 EOF를 제공하면 배열 실행과 마지막 표본 기록 후 종료한다. 초기 배열 오류는 하네스 오류로 종료하며, 표준 입력 명령 오류는 기록한 뒤 다음 입력을 받을 수 있다. 오류 기록은 지워지지 않으므로 정상 시험을 다시 할 때는 새 실행·새 출력 폴더를 쓴다.

## 1,320초 soak와 실행 중 단계 변경

기본 시험 요청은 **1,320초**로 잡는다. 하네스에 고정 기본 시간이 있는 것은 아니며 아래 `soak` 값이 초 단위 요청 시간이다. 분석기는 이 중 정상 활성 상태로 관측된 시간이 **1,200초 이상**인지 별도로 검사한다. 로딩과 메뉴 탐색은 먼저 끝내고 필드 등 원하는 장면에서 시작한다.

반복 단계를 `local/feedback/lane-stability/soak-steps.json`에 JSON 배열로 준비한다. 예시는 입력 형식 설명용이며 모든 장면에서 필드 이동·메뉴·전투에 도달하는 절차를 보장하지 않는다.

```json
[
  {"key":"ArrowRight","hold":200,"wait":600},
  {"key":"ArrowDown","hold":200,"wait":600},
  {"key":"z","hold":200,"wait":800},
  {"key":"x","hold":200,"wait":800},
  {"visibility":true,"audio":true},
  {"wait":5000}
]
```

하네스 입력:

```json
{"soak":1320,"stepsFile":"local/feedback/lane-stability/soak-steps.json"}
```

`stepsFile`은 **매 cycle 시작에 다시 읽는다.** 실행 중 같은 파일을 수정하면 다음 cycle부터 반영된다. 현재 실행 중인 cycle의 단계는 바뀌지 않는다. 별도 완성 JSON 파일을 준비한 뒤 이 작업 폴더의 해당 단계 파일로 교체해, 하네스가 쓰는 도중의 불완전한 JSON을 읽지 않게 한다. 바뀐 단계는 실제 `actions.jsonl`에서 확인하고 최종 보고서에 변경 시점과 이유를 남긴다.

`stepsFile`이 없으면 `{"soak":1320,"steps":[...]}`의 배열을 사용한다. 둘 다 있으면 파일이 우선한다. 빈 배열은 진행 시험으로 사용하지 않는다. 파일의 UTF-8 BOM은 제거하고 파싱하지만 잘린 JSON이나 없는 파일은 오류가 된다.

soak가 실행되는 동안 후속 표준 입력 명령은 해당 명령이 끝날 때까지 처리되지 않는다. 동작을 바꾸려면 단계 파일을 사용한다. 각 cycle 끝에 `soak-NNN.png`를 남기고 `SOAK` 상태를 출력한다. 시간은 cycle 사이에서 검사하므로 마지막 cycle 길이만큼 요청 시간을 넘길 수 있다. 관측된 오류가 있으면 cycle 끝에서 soak를 중단하며 정상 `end`가 없는 구간은 분석에서 실패한다.

주기 표본은 약 10초 간격이다. 표본 수집 중에는 겹친 수집을 건너뛰며, 새로고침 중에는 수집을 일시 보류한다. 숨김·관리 창 표본과 관측 공백은 활성 시간에서 제외된다. 1,320초를 요청해도 활성 1,200초가 부족할 수 있으므로 분석 결과에 따라 **단일 soak 시간을 늘려 재시험**한다. 여러 짧은 soak의 시간을 합쳐 20분으로 판정하지 않는다.

## 출력 파일과 저장 검증

| 파일 | 내용 |
| --- | --- |
| `metrics.jsonl` | 시간, generation, Wasm 크기 배열, JS heap, draws/RAF, 오디오 상태·sampleRate, 상태 문구, hidden/overlay, 캔버스 PNG의 SHA-256·크기, CDP 메트릭 |
| `errors.jsonl` | 런타임·pageerror·crash·진단·표본·명령·하네스 오류. 오류가 없으면 파일이 없을 수 있다. |
| `actions.jsonl` | 실행 요청과 반복 단계. 요청 기록이지 성공 완료 기록은 아니다. |
| `soak.jsonl` | 구간별 begin/end, 요청 시간, 실제 종료 시간, cycles, 오류 목록 |
| `soak-summary.json` | 마지막으로 정상 종료한 soak의 요약. 여러 구간을 비교할 때는 `soak.jsonl`을 사용한다. |
| `summary.json` | 하네스 전체 경과 시간과 오류. 가져오기·대기 시간도 포함하므로 soak 시간으로 쓰지 않는다. |
| `console.jsonl`, `diagnostic-log.txt` | 브라우저 콘솔과 마지막으로 읽은 화면 진단 기록. 진단 파일은 표본마다 덮어쓴다. |
| `screens.jsonl`, `*.png` | 이름·해시가 붙은 전체 페이지 화면 증거와 cycle 화면 |
| 명령 이름의 `*.json`, `*.zip` | OPFS 세이브 목록·해시 또는 내보낸 세이브 ZIP |

게임 안에서 실제 저장한 뒤 `saves`와 `backup`을 남기고, `reload` 또는 `reopen` 후 다시 `saves`를 기록한다. 파일 크기·해시 유지와 함께 실제 불러오기 후 화면도 확인한다. 해시 일치만으로 세이브를 게임에서 정상 로드했다고 주장하지 않는다. `saves` 명령은 현재 OPFS를 검사하므로 IndexedDB 대체 경로의 저장 검증을 대신하지 않는다.

## 분석 실행과 판정

하네스 종료 후 그 실행의 출력 디렉터리를 분석한다. 아래의 `run-example`은 실제 실행 디렉터리 이름으로 바꾼다.

```powershell
$analysisText = & node tools/stability-analyze.mjs local/feedback/lane-stability/run-example
$analysisCode = $LASTEXITCODE
$analysisText | Set-Content -Encoding UTF8 -LiteralPath 'local/feedback/lane-stability/run-example/analysis.json'
$analysisCode
```

분석 JSON의 최상위 `memory`와 `generations`는 전체 실행이다. `soaks[]` 안의 `begin/end`, `firstSample/lastSample`, `measuredSeconds`, `sampledSeconds`, `activeSeconds`, `memory`, `cycles`는 **그 soak 내부 표본만** 사용한다.

| 판정 | 의미와 종료 코드 |
| --- | --- |
| `PASS` | 종료된 각 soak가 실측·활성 관측 모두 1,200초 이상이며, 관측·필수 메모리·화면 변화 조건을 충족하고 기록된 오류나 전체 실행의 미검토 정지 후보가 없다. 종료 코드 0. |
| `REVIEW` | 실패 조건은 없지만 같은 화면 해시가 활성 상태에서 30초 이상 이어진 후보가 있다. 정상 정적 장면인지 화면 증거를 사람이 판단한다. 자동 통과하지 않으며 종료 코드 1. |
| `FAIL` | 오류, 미종료·짧은 soak, 활성 시간 부족, 표본 공백, 필수 메모리 누락, 화면 변화 증거 없음 또는 손상된 입력 등이 있다. 종료 코드 1. |

시작·끝 경계의 관측 공백과 표본 사이 최대 간격은 각각 30초 이하여야 한다. 모든 soak 표본에 비어 있지 않은 유효한 `wasmBytes`와 `heap.used/total`이 필요하다. 활성 시간은 같은 generation의 연속 두 표본이 모두 `hidden=false`, `overlay=false`이고 화면 해시가 있으며 간격이 30초 이내일 때만 합산한다. 정확한 첫·끝 표본으로 1,200초를 채우면 통과할 수 있지만, 10초 간격 표본 사이에 일시정지가 끼면 앞뒤 두 구간이 제외될 수 있다.

정지 후보를 정상 장면으로 판단하더라도 원시 결과를 PASS로 덮어쓰지 않는다. `analysis.json`의 REVIEW와 화면 근거를 함께 보존하고 보고서에서 판단을 설명한다. CLI 사용법 오류는 종료 코드 2다. 하네스의 종료 코드 0은 명령 실행 중 기록한 오류가 없다는 뜻이며, 장시간 안정성 PASS를 대신하지 않는다.

soak 밖의 시작·새로고침·재가져오기 구간도 `generations`의 정지 후보를 검토한다. 이 구간에 30초 이상 같은 화면이 있으면 단일 soak가 PASS여도 전체 실행은 `REVIEW`다. PASS만으로 세이브 로드가 성공했다고 판단하지 않는다. 이전 실행 로그가 있는 화면에서 준비 문구를 발견한 것과 실제 게임 화면이 나타난 것은 서로 다른 증거다.

## 해석 한계와 미검증 항목

- `draws`는 메인 문맥의 WebGL 호출 계측이다. 실제 렌더링 워커에서 그려지는 게임은 화면이 움직여도 0일 수 있다. RAF 증가는 브라우저 콜백 진행이지 게임 진행 증거가 아니다. 분석기는 활성 표본의 캔버스 해시 변화를 사용한다.
- 캔버스 해시 변화는 화면 변화만 나타낸다. 필드 이동·대화·메뉴·실제 전투 진입 여부는 PNG를 직접 확인한다. 반대로 같은 해시는 정상 메뉴·대사 대기일 수 있어 정지 후보를 REVIEW로 분리한다.
- `wasmBytes`는 관측된 WebAssembly.Memory 버퍼 용량이며 사용 중인 게임 데이터의 정확한 양이 아니다. `heap`과 CDP heap은 해당 계측 범위의 JS heap이다. 원시 메트릭, Wasm 합계, JS heap 어느 것도 브라우저 전체 프로세스 RSS나 GPU·모든 워커 메모리를 합한 값이 아니다. 서로 단순 합산해 총 메모리라고 보고하지 않는다. `canvasBytes`는 캔버스 스크린숏 PNG 파일 크기다.
- synthetic `visibility`는 JavaScript 상태와 이벤트를 흉내 낸다. 실제 iOS 앱 전환·OS 정지·메모리 압박·Safari 오디오 중단을 재현하지 않는다. 400ms 숨김은 10초 주기 표본 사이에서 끝날 수 있으며 활성 시간은 표본에 근거한 관측치다.
- Chrome의 모바일 viewport·터치 설정은 iPhone Safari/PWA 실기기 시험이 아니다. 오디오 `running` 상태와 sampleRate는 실제 소리를 들었다는 증거가 아니다.
- 이 관리 환경의 전용 Chrome 직접 실행은 `spawn EPERM`, PowerShell을 통한 Chrome 실행은 ChromeIPC 접근 거부로 막혔다. **실제 브라우저 프로세스를 종료하고 같은 프로필로 다시 띄운 저장 유지 시험은 미검증**이다. 같은 context의 reload/reopen 또는 새 CDP context 생성으로 이 항목을 대체했다고 쓰지 않는다.
- 공유 CDP 하네스는 자신의 context를 닫으면 끝난다. `STABILITY_PROFILE`을 지정해도 CDP context가 디스크 영속 프로필로 바뀌지 않는다. 다른 사용자의 공유 Chrome을 종료해 재시작을 시험하지 않는다.

분석기 회귀 시험은 `node --test --test-isolation=none tools/stability-analyze.test.mjs`로 실행할 수 있다. 이 환경에서 기본 Node 시험 격리는 자식 프로세스 `spawn EPERM`이 발생해 격리 해제 옵션을 사용했다. 앱 검증은 `app/`에서 `npm.cmd test -- --reporter=dot`와 `npm.cmd run build`를 사용한다.

보고서를 마무리할 때 실제 결과 파일과 실패·REVIEW·미검증 항목을 함께 적는다. `git status`로 게임 자료와 증거가 추적되지 않는지 확인하고 요청된 작업 브랜치에 로컬 커밋한다. 권한 때문에 커밋할 수 없으면 그 오류를 보고서에 남긴다.
