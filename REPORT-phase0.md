# phase0 보고서

## 결과

타이틀 화면 검증 목표는 미달성이다. ZIP 추출과 무결성·Git 제외 검증은 수행했지만, 실행기 다운로드가 WinError 10013으로 차단되어 게임을 브라우저에서 실행하지 못했다.

## 실행기와 출처

우선 후보는 mkxp-z libretro Emscripten이다. [공식 저장소 README](https://github.com/white-axe/mkxp-z-libretro-emscripten)는 MRI 기반 VX/VX Ace 지원과 RetroArch 웹 프런트엔드를 설명한다. [pulsejet/mkxp-web](https://github.com/pulsejet/mkxp-web)은 mruby 웹 경로가 RGSS1 전용이므로 후순위다.

- 시험 사이트: https://white-axe.github.io/mkxp-z-libretro-emscripten/
- 코어 소스: https://github.com/white-axe/mkxp-z
- 웹 조사에 표시된 코어 서브모듈 축약 커밋: 5cd3203. 실제 배포 바이너리의 대응 커밋은 미확인이다.
- 코어 라이선스: [Libretro 공식 문서](https://docs.libretro.com/library/mkxp-z/) 표기 GPLv2. 사이트·RetroArch·종속물의 라이선스는 실물 확보 후 별도 확인해야 한다.
- 다운로드한 외부 코드·바이너리: 없음. 실행기 버전은 아직 고정하지 못했다.

## 수행한 작업과 증거

기존 .gitignore를 유지했다. local/, node_modules/, emsdk/, build/, dist/, .cache/가 제외되어 있다. git check-ignore로 게임 자료와 주요 산출물 경로 제외를 확인했다.

원본 ZIP 396,607,872바이트에서 파일 1,250개, 총 414,435,427바이트를 local/game/DragonBallZ_RPG_Ver1.072/에 추출했다. 원시 ZIP 이름을 판독해 CP932 743개와 ASCII를 포함한 무플래그 UTF-8 507개를 처리했다. 일본어 설명서·오디오 이름을 목록에서 확인했다. 모든 파일은 ZIP CRC 검사와 저장 후 바이트 비교를 통과했다.

Game.rgss2a는 원래 위치에 그대로 유지했다. 크기 106,035,954바이트, SHA-256은 30470dd36b2165bd5f3ba23103ab0e0712ed114e49a9ba154e0a2cb0e46af1cb 이다. Game.exe 및 DLL은 실행하지 않았다.

- local/logs/phase0-extraction.json: 파일별 경로·인코딩·크기·SHA-256.
- local/logs/phase0-environment.json: 다운로드 오류 원문·서버 바인딩·Chrome 설치 경로·ignore 검사.
- tools/phase0_extract.py: 재실행 가능한 추출 도구. 기존 파일이 원본과 다르면 덮어쓰지 않고 멈춘다.

## 실행 방법 및 확인하지 못한 것

저장소 루트에서 실제 성공한 명령: python -X utf8 tools/phase0_extract.py

127.0.0.1:8765에서 Python HTTP 서버 바인딩 후 즉시 닫는 검사는 성공했다. Chrome 실행 파일은 C:/Program Files/Google/Chrome/Application/chrome.exe에 존재한다. 게임을 제공하는 서버를 띄우거나 Chrome으로 게임을 실행한 것은 아니다.

실행기 정적 파일을 local/runner에 확보한 뒤 사용할 서버 명령 예시: python -m http.server 8765 --bind 127.0.0.1 --directory local/runner

위 서버 명령으로 게임 실행을 검증하지 않았다. 공식 README의 게임 로딩 절차는 게임 폴더 내용을 무압축 ZIP으로 묶어 확장자를 .mkxpz로 지정하고, RetroArch의 Add Content → Load Content → Start Directory에서 선택하는 방식이다. rgss2a·글꼴 파일의 압축은 탐색 지연을 유발할 수 있다고 설명한다. 이번에는 재포장·업로드를 수행하지 않았다.

미완료: 타이틀, 처음부터 선택 후 첫 장면, rgss2a 직접 읽기, Ruby 오류 확인과 대체 패치, local/shots/phase0-*.png. 실행하지 못했으므로 스크립트 이름·줄 번호를 가진 오류도 없다. 원본 Scripts.rvdata는 수정하지 않았다.

## 오류 목록

1. 기본 exec_command: Failed to create unified exec process / helper_unknown_error: setup refresh had errors. 대체 Node 자식 프로세스로 Python/Git을 실행했다.
2. Python urllib.request의 GitHub API 및 시험 사이트 HTTPS 연결: PermissionError: [WinError 10013] 액세스 권한에 의해 숨겨진 소켓에 액세스를 시도했습니다. 실행기 확보를 막은 직접 원인이다. 권한 상승이나 차단 우회는 하지 않았다.
3. 초기 Python 출력의 cp949 UnicodeEncodeError: 이후 -X utf8로 정상 출력했다. 추출 데이터 오류는 아니다.
4. 웹 조사 도구의 시험 사이트 및 COPYING 직접 열기 실패: GitHub README 검색 결과와 Libretro 공식 문서로 후보만 조사했다.

## 아이폰 Safari 예상 검증 과제

다음은 실기기 확인 결과가 아닌 후속 검증 과제다.

- wasm 크기: 다운로드 실패로 실측값 없음. 배포본 크기와 최초 로딩 시간을 측정해야 한다.
- 메모리: 추출된 게임만 약 395MiB다. 게임 묶음·가상 파일시스템·디코딩 자원이 동시에 유지되면 메모리가 늘어날 수 있다. PC부터 최대 사용량을 측정해야 한다.
- 오디오: ogg·mid 파일이 있다. wasm 내부 디코더, MIDI 합성기와 사운드폰트, Safari 사용자 동작 후 오디오 시작을 확인해야 한다. 재생은 미확인이다.
- SharedArrayBuffer: JS/wasm 미확보로 필요 여부 미확인. 스레드 빌드 여부를 확인한 뒤 필요하면 COOP/COEP와 crossOriginIsolated를 검사해야 한다.
- Win32API: AGENTS.md의 기존 분석에 나온 146/147/150/169는 위험 후보다. 실제 오류가 나오면 이름·줄·원문을 기록하고 최소 Ruby 패치를 patches/에 작성해야 한다. 추측성 패치는 적용하지 않았다.

## 다음 제안

HTTPS 다운로드가 허용되는 실행 환경에서 같은 phase0를 재개하고 실행기 커밋·라이선스·해시를 고정한 뒤 타이틀과 첫 장면을 캡처해야 한다. PWA·가상 패드·아이폰 최적화는 시작하지 않았다. 이 보고서를 남기고 phase0에서 멈춘다.

## 최종 검증과 커밋 차단

추출 도구를 재실행하여 동일한 1,250개 파일의 바이트 일치를 다시 확인했다. git ls-files local 결과는 비어 있으며 git status에 게임 자료는 나타나지 않았다. 커밋 이메일 holy226@users.noreply.github.com을 확인했다.

git add -- .gitignore PROGRESS.md REPORT-phase0.md tools/phase0_extract.py 는 다음 오류로 실패했다: fatal: Unable to create D:/격신프리저2/rpg-web/.git/index.lock: Permission denied. 현재 환경의 .git 쓰기 제한으로 스테이징과 커밋을 완료하지 못했다. 권한 우회는 하지 않았다. 관련 로그는 local/logs/phase0-final-verification.json에 있다.

허용되는 환경에서 사용할 커밋 메시지: Record phase0 extraction and runner blocker. 메시지 마지막에 Co-Authored-By: Codex <noreply@openai.com>을 붙여야 한다.
