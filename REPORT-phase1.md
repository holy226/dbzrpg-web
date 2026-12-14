# phase1 보고서 — 타이틀부터 필드 이동까지 확인

2026-12-15. **최신 시험 묶음으로 한글 타이틀 → 게임스타트(처음부터) → 오프닝 → 필드에서 목적지 선택 및 캐릭터 이동 확정까지 예외 없이 진행함을 직접 확인했다.** 제공된 시험 전용 headless Chrome(CDP 127.0.0.1:9222)과 로컬 서버를 사용했다. 이 단계에서 멈추며 커밋은 Claude가 한다.

## 최종 묶음

| 항목 | 값 |
|---|---|
| 경로 | `local/runner/aeth/aetherion.mkxpz` |
| 크기 | **441,422,259바이트** |
| SHA-256 | `46dfe805c366c7bfa1ccdca0b0c9576e7bbc67802e6e3cc7ac8a321e7d8e27c9` |
| 형식 | ZIP_STORED, 1,248항목 |
| 스크립트 | 원래 174개 중 DLL 의존 4개 교체, Main 직전 글꼴 항목 추가로 175개 |
| preload | `Web/encoding.rb`, `Web/legacy_numeric.rb` |

원본/한글판의 Game.ini와 Game.rgss2a, 기존 `local/runner/dbzrpg-ko.mkxpz`의 생성 전후 해시가 같다. 교체하지 않은 170개 스크립트는 ID·이름·압축 본문까지 보존했다. 게임 원문·추출 자료·묶음·시험 증거는 local 아래에만 두었다. 게임 EXE/DLL은 실행하지 않았고 묶음에서도 제외했다. git·커밋·push·배포는 하지 않았다.

## 이번에 찾고 고친 원인

### 1. Marshal 보정만으로 해결되지 않은 인코딩 충돌

`local/feedback/run6.txt`의 실패를 run7에서 직접 재현했다. 진단 로그에서 148번 include?의 수신자(맵 이벤트 문자열)는 **UTF-8**, 인수(스크립트 리터럴)는 **ASCII-8BIT**였고, 양쪽 바이트는 같은 일본어 UTF-8 바이트열이었다. 증거: `local/feedback/run7/console.txt`의 `[web-encoding-diag]`와 예외 스택.

코어 소스 확인:

- `binding-sandbox/sandbox.h:97`: Ruby 1.8 구문 호환 여부를 판단한다.
- `binding-sandbox/binding-sandbox.cpp:1008`: 해당 모드에서는 코어의 Marshal UTF-8 보정을 건너뛴다.
- 같은 파일 407행 이후: load_data는 동적으로 Marshal.load를 호출한다. 따라서 기존 Marshal 패치는 실제로 이 경로에도 적용된다.
- `binding-sandbox/binding-util.cpp:248`: Ruby 1.8 모드의 mkxp_str_new는 UTF-8 문자열 생성 대신 rb_str_new를 사용한다. 풀린 게임 소스가 ASCII-8BIT가 될 수 있다.
- `binding-sandbox/binding-sandbox.cpp:1233` 이후: 코어가 모든 소스를 풀어 `$RGSS_SCRIPTS`의 네 번째 요소(slot 3)에 넣고, preload를 실행한 뒤 이 소스를 eval한다.

`patches/encoding.rb`에서 다음 두 경계를 함께 보정했다.

1. Marshal.load/restore 콜백에서 유효한 UTF-8 바이트열인 ASCII-8BIT 문자열의 태그를 UTF-8로 바꾼다. 바이트 자체와 유효하지 않은 바이너리는 보존한다. 기존 사용자 콜백도 유지한다.
2. preload 시 `$RGSS_SCRIPTS`의 **평가할 소스**를 UTF-8로 지정한다. 원본 소스의 바이트·줄 번호·구문 호환 모드는 유지한다. 압축 스크립트 파일을 다시 편집하거나 개별 include?를 덮어쓰지 않는다.

이 수정 후 run8에서 타이틀과 오프닝 대사를 통과했고 run10/run11에서도 재현됐다. 객체 그래프를 다시 순회하는 추가 패치는 필요하지 않았다. 시작 검사에서 한글/일본어 비교, 공유·순환 참조, 바이너리 바이트, 사용자 콜백 보존과 `UTF-8 eval sources ready: 175`를 확인했다. 임시 String#include? 진단 래퍼는 최종 묶음에서 제거했다.

### 2. 이동 확정 뒤 Numeric#prec_i 누락

run10에서 필드에 도착한 뒤 방향키로 목적지를 고르고 z로 이동을 확정하자, `139:Field_Main:649`의 조우 계산에서 `undefined method prec_i for Integer`가 발생했다. 증거: `local/feedback/run10/console.txt`, `end.png`.

게임에는 prec_i/prec_f 표기가 소스 텍스트 기준 393건(주석 포함) 있다. `patches/legacy_numeric.rb`에서 Numeric#prec_i를 to_i, Numeric#prec_f를 to_f로 복원했다. 기존 메서드가 있으면 덮어쓰지 않는다. 시작 시 정수·소수·음수의 변환을 검사한다.

새 묶음의 run11에서 같은 이동 확정과 조우 계산을 예외 없이 통과했다. 이동 카드가 소비되고 오공이 거북집 옆에서 바다 쪽으로 이동했음을 스크린숏으로 확인했다.

## 이전 패치도 유지한 것

- INI: 소문자 game.ini 요청을 실제 Game.ini로 연결하고 순수 Ruby로 읽는다. 변경 설정은 별도 WebSettings.ini에 쓴다. 생성 INI의 Title/windowTitle은 저장 경로를 유지하도록 `DBZRPG-KO-Web-v1`로 고정한다.
- EasyConv: 웹 UTF-8 경로에서 ANSI 왕복 변환을 제거한다.
- Bitmap: DLL 대신 RGSS2 공개 API를 쓴다. blur와 특수 합성/재착색은 근사이며 원래 DLL과 동등한 구현은 아니다. 큰 이미지의 Ruby 픽셀 순회에는 성능 부담이 있다.
- 디버그 창: 비활성화하되 p/print와 오류 출력은 유지한다.
- 글꼴: OFL의 Galmuri11을 수정 없이 동봉한다. FreeType family `Galmuri11`을 사용하고 SFNT 별칭 `Galmuri11 Regular`도 그쪽으로 매핑한다. Font.exist?뿐 아니라 실제 draw_text를 크기/굵기/기울임 조합으로 검사한다. 글꼴 크기와 창 배치는 원래 값을 유지한다.

## 직접 시험한 증거

최종 시험: **`local/feedback/run11/`**. 최신 묶음으로 시작해 약 310초 동안 진행했으며, console.txt에 Ruby 예외·fatal msgbox·terminating이 없고 summary.txt는 `ended=false`다. 처음 서비스 워커를 설치할 때의 재로드 안내, 일부 404 및 구문 경고는 남아 있으며 게임 Ruby 예외와 구별했다.

| 확인 장면 | 스크린숏 |
|---|---|
| 한글 타이틀 및 게임스타트 | `local/feedback/run11/a01.png` |
| 처음부터 진입 후 한글 오프닝 대사 | `local/feedback/run11/a07.png` |
| 필드 도착 및 이동 전 | `local/feedback/run11/field-before.png` |
| 오른쪽 목적지 선택 | `local/feedback/run11/field-right.png` |
| 아래쪽 목적지 선택 | `local/feedback/run11/field-down.png` |
| z 확정 후 실제 이동 | `local/feedback/run11/field-after-move.png` |
| 이동 후 대기 | `local/feedback/run11/field-after-wait.png` |
| 추가 10초 대기 후 정상 필드 | `local/feedback/run11/field-final.png` |

이 게임은 **z=결정, x=취소**다. 필드에서 이동 항목/카드를 선택하고 방향키로 목적지를 고른 뒤 z로 확정한다. 방향키 직후에는 커서와 카메라만 움직일 수 있다. 실제 이동은 확정 후 지형·거북집과 오공의 상대 위치 변화 및 카드 소비로 판단했다. 카메라가 오공을 따라가므로 화면 중심 좌표만 비교하면 안 된다.

재현 입력은 `tools/steps-phase1-field.json`에 저장했다. 하네스는 step 레코드로 입력과 시점을 console.txt에 남긴다. 시험용 새 컨텍스트를 사용하므로 기존 사용자 세이브를 지우지 않는다.

run11은 대화식 하네스의 연결 종료 대기 때문에 요약 작성 뒤 Node 프로세스를 정리했다. 게임 예외에 따른 종료가 아니다. 이후 하네스에 readline 정리와 컨텍스트 종료 대기 상한을 넣었고, `local/feedback/harness-cleanup-check/`의 별도 짧은 시험은 종료 코드 0으로 끝났다. 전체 게임 검증은 run11 스크린숏/로그를 기준으로 한다.

## 오프라인 검증과 재생성

```powershell
python tools/phase1_build.py
python tools/phase1_verify.py
```

- Python 시험 **14개 통과**. Marshal 부분집합, 경로 안전성, INI 생성, 스크립트 보존, preload 포함, 실제 FreeType family와 크기별 렌더링 등을 검사했다.
- 최종 ZIP CRC·SHA-256·패치 원문 일치·원본 보호 해시 검사 통과. EXE/DLL 항목 0개.
- 증거: `local/logs/phase1-build.json`, `phase1-tests.txt`, `phase1-verification.json`.
- 브라우저 검증과 최종 묶음 해시 연결: `local/logs/phase1-browser-verification.json`.
- 묶음 생성은 Python 표준 라이브러리만 사용한다. 글꼴 시험은 이미 설치된 Pillow/FreeType을 사용한다. 글꼴/OFL 출처는 `vendor/fonts/README.md`에 있다.

## 남은 범위

이번 요청의 **타이틀부터 첫 필드 이동까지**는 확인했다. 아래는 아직 확인하지 않았으며 성공을 주장하지 않는다.

- 게임 저장 → 새로고침/브라우저 재시작 → 불러오기와 WebSettings.ini 영속성.
- ogg/mid 실제 청취 및 전체 음악 호환성. libretro 소스에는 내장 GMGSx.sf2 경로가 있어 외부 SF2 부재만으로 무음을 단정하지 않는다.
- 이후 전투·다른 시나리오·모든 메뉴·엔딩의 장시간 플레이.
- iPhone Safari/PWA, 오프라인 실행, 가상 패드·8BitDo, 저장 공간 부족 및 메모리 한계.
- 인터넷 릴리스 해시/출처 재검증, git diff/status/check-ignore와 커밋은 Claude 검토 사항이다.

다음 단계에서는 사용자 기기에서 원본 ZIP/한글 패치를 받아 Worker에서 오버레이를 만들고 OPFS로 스트리밍하는 구성이 적합하다. RGSSAD uint32 XOR, Scripts 전용 Marshal, zlib, ZIP_STORED는 현재 도구 구조를 JS로 옮길 수 있다. 약 421MiB 결과물과 원본/캐시/임시 파일을 모두 메모리에 중복 보관하지 않아야 한다. 게임 자료는 배포하지 않는다. 이번에는 이 다음 단계 구현을 시작하지 않았다.
