# phase1 보고서 — 웹 패치 및 시험 묶음

2026-12-15. 요청된 오프라인 작업을 수행하고 이 단계에서 멈춘다. **PC 브라우저에서 플레이 가능하다는 목표는 아직 검증되지 않았다.** 브라우저·루비 실행 검증은 Claude에게 `REQUESTS.md`로 인계한다.

## 결과물

| 항목 | 경로/결과 |
|---|---|
| 시험 묶음 | `local/runner/aeth/aetherion.mkxpz` |
| 크기 | 441,418,422바이트 (약 421MiB) |
| SHA-256 | `787fe9c2a86ec1cbf06ef1fba6ef76774c7e3d27dd86fa74235f6b62f10093df` |
| 구조 | 무압축 ZIP_STORED, 루트에 Game.ini/mkxp.json/Game.rgss2a, 1,246항목 |
| 웹 패치 | `patches/easy_conv.rb`, `ini_file.rb`, `bitmap.rb`, `debug_window.rb`, `font.rb` |
| 생성/검증 도구 | `tools/phase1_build.py`, `tools/phase1_verify.py`, `tools/test_phase1.py` |
| 사용법/이식 설명 | `tools/README-phase1.md` |
| 글꼴 | `vendor/fonts/Galmuri11.ttf`, `OFL-Galmuri.txt`, `README.md` |

기존 `local/runner/dbzrpg-ko.mkxpz`, 원본/한글판 Game.ini와 Game.rgss2a는 생성 전후 SHA-256이 일치했다. 게임 EXE/DLL은 실행하지 않았고 시험 ZIP에도 넣지 않았다. 인터넷·브라우저·git 명령은 사용하지 않았다.

## 구현과 근거

제공받은 커밋 5f9bf61의 소스를 읽었다. git으로 커밋을 재확인하지는 않았다.

- `local/runner-src/mkxp-z/src/config.cpp:114`의 MKXPZ_RETRO 분기는 mkxp.json을 코어 파일시스템으로 읽는다. `core.cpp:999` 근처에서 libretro도 Config::read를 호출한다. `config.cpp:389` 이후 preloadScript/fontSub를 채우며 `binding-sandbox/binding-sandbox.cpp:1294` 근처에서 preload를 실행한다.
- preload 지원 자체는 소스로 확인했지만, 원래 150번의 Win32API 생성과 147번 사용을 그대로 두면 후속 코드가 실행된다. 그래서 원래 순서에서 4개 항목을 교체한 `Data/ScriptsWeb.rvdata`를 생성하고 Game.ini의 Scripts를 그쪽으로 지정했다. 기존 archive는 바꾸지 않는다. 고유 파일명으로 원래 archive의 Scripts.rvdata와 충돌하지 않는다.
- 한글판에서 직접 복호화한 스크립트 174개를 조사했다. 원문 저장 위치는 `local/work-phase1/ko-scripts/`뿐이며 저장소용 파일에는 복사하지 않았다. 146/147/150/169를 교체하고 172 Main 직전에 새 글꼴 항목을 넣어 총 175개다. 나머지 170개는 ID·이름·zlib 본문까지 동일하다.
- mkxp.json을 새로 만들면 원래 설정 부재 시의 syntaxTransform 기본값이 달라진다. 따라서 기존 호환 변환을 유지하도록 `syntaxTransform: 2`를 명시했다. RGSS2, 640×480도 명시했다.
- 생성한 Game.ini는 UTF-8이고 Title/windowTitle을 `DBZRPG-KO-Web-v1`로 고정했다. CP949 원본은 수정하지 않는다. 코어가 제목으로 저장 디렉터리를 정하므로 이후 버전에서 이 식별자를 함부로 바꾸면 안 된다.

## 적용한 오류 대응 (런타임 해결 여부는 미확인)

| 원인/의존 | 구현 |
|---|---|
| game.ini 대소문자 검사 실패 | filename을 대소문자 무시해 검증한 뒤 실제 Game.ini를 읽는다. 파일 없음으로 강제 종료하지 않는다. |
| kernel32 INI API | 순수 Ruby 파서로 section/key 대소문자 무시, 없는 값/빈 값은 nil, 쓰기는 별도 WebSettings.ini에 보관한다. |
| MultiByteToWideChar 등 | 웹 UTF-8 경로에서 문자열 통과 및 NUL 제거. 다른 ANSI 입력 일반 변환은 지원하지 않는다. |
| hn_rg_bitmap DLL | get/set_pixel은 코어 원래 메서드 유지. blur2는 Bitmap.blur 반복, change_tone은 알파 보존 RGB 재착색, blend_blt는 일반 blt로 대체. BGRA 직렬화도 Ruby로 구현했다. |
| hn_dwin DLL | 디버그 창 함수 무효화. p/print 및 게임 오류 출력은 유지한다. |
| CP949 제목 | 생성 INI의 안정적인 ASCII 제목으로 교체. |
| 한글 미포함 UmePlus | Font.default_name 및 fontSub를 Galmuri11 Regular로 지정. 원래 글꼴 크기는 유지한다. |

Bitmap의 blur 반경/특수 합성/색조는 원래 DLL과 동등하지 않다. 마스크·모자이크·주소 접근·PNG 출력 등 호출이 확인되지 않은 확장 API는 구현하지 않았다. 필요하면 런타임 예외와 호출부를 근거로 추가해야 한다. 색 변경과 픽셀 직렬화는 Ruby 픽셀 순회이므로 큰 이미지에서 성능 위험이 있다.

## 글꼴

Galmuri v2.40.4 제공본을 선택하고 파일/동봉 OFL을 수정 없이 복사했다. SFNT family는 **Galmuri11 Regular**이며 코어의 `src/display/font.cpp:350` 이후 family 등록 방식에 맞췄다. 출처는 `vendor/fonts/README.md`에 적었다.

오프라인 글꼴 검사에서 한글 완성형 11,172자와 한글 메뉴/일본어 가나 표본 포함을 확인했다. Neo둥근모 v1.601은 가나 표본 10자를 포함하지 않아 최종 선택에서 제외했다. 모든 일본어 한자나 실제 게임 화면의 폭까지 보장하는 검사는 아니다. 증거: `local/logs/phase1-font.json`. 인터넷 릴리스 진위/해시는 Claude 확인 요청 사항이다.

## 실제로 확인한 것

- `python tools/phase1_build.py`: 생성 및 ZIP CRC 검사 통과. 원본/한글판 INI·archive와 보존 묶음의 해시 일치. 증거 `local/logs/phase1-build.json`.
- `python tools/phase1_verify.py`: Python 시험 10개 통과, 최종 묶음 SHA/CRC·패치 원문 일치·실행 파일/DLL 0개·스크립트 경로 확인. 증거 `local/logs/phase1-tests.txt`, `local/logs/phase1-verification.json`.
- 시험 범위: Marshal 고정 바이트/정수 경계/참조·문자열 속성/잘린 입력 거부, RGSSAD 복호화 벡터, 경로 탈출 거부, 원본/기존 묶음 덮어쓰기 방지, CP949 INI 생성, 스크립트 교체/나머지 보존.
- 도구 구현 전 시험은 모듈 부재로 실패했다. 처음 임시 폴더 방식은 이 환경의 접근 거부로 실패하여 고정 local/work-phase1 시험 경로로 바꾼 뒤 통과했다. 추가한 원본 덮어쓰기 방지 시험도 기능 부재 실패 후 구현해 통과했다.

## 아직 확인하지 못한 것

| 항목 | 상태/필요한 증거 |
|---|---|
| 루비 문법·코어 실행 | ruby 명령이 없어 미실행. Python 검사는 Ruby 실행을 대신하지 않는다. |
| 타이틀/첫 대사/첫 조작 | 브라우저 미실행. `local/shots/phase1-*.png`는 새로 생성하지 않았다. |
| 콘솔 오류 해결 | 기존 증거는 `local/feedback/run1.txt`의 INI 메시지뿐. 새 묶음의 런타임 해결은 미확인. |
| 저장/새로고침/불러오기 | 미확인. WebSettings.ini와 SaveN.rvdata의 OPFS 영속성을 시험해야 한다. |
| ogg/mid | 재생 미확인. 원본 Audio에는 ogg 1,009개, mid 52개가 있다. |
| git 제외/커밋 | .gitignore의 /local/ 규칙을 파일로 읽었으나 git 검증은 실행하지 않았다. Claude가 status/check-ignore 확인 후 커밋한다. |

MIDI 소스 `src/audio/sharedmidistate.h:163` 이후는 libretro에서 내장 `mkxp_gmgsx_sf2`를 `/GMGSx.sf2`로 제공하고 설정이 비면 로드한다. 따라서 외부 SF2가 없어서 무음이라고 단정할 수 없다. 실제 무음이면 FluidSynth 로드 로그·오디오 잠금부터 조사하고, 내장 로딩 실패일 때만 라이선스가 확인된 외부 GM SF2를 `midiSoundFont`로 지정하는 대안을 검토한다.

## iPhone/PWA 다음 단계 제안

1. 사용자가 파일 선택기로 원본 ZIP/한글 패치를 한 번 넣도록 한다. 원본 ZIP은 CP932/UTF-8 이름을 판별한다. 현재 도구는 추출 폴더와 이미 해제된 한글 패치만 받으며 암호 ZIP 해제는 구현하지 않았다.
2. Worker에서 RGSSAD uint32 XOR와 Scripts 전용 Marshal 부분집합, zlib, ZIP_STORED 오버레이를 구현한다. Python 객체를 통째로 변환하지 않고 바이트열과 배열로 처리하면 JS DataView/Uint8Array로 옮길 수 있다. 패치 원문만 앱 정적 자원으로 포함한다.
3. 원본 자료는 배포하지 않고 사용자 기기 OPFS로 스트리밍한다. 현재 Python 도구도 게임 전체를 메모리에 올리지 않고 파일을 1MiB씩 복사한다. Scripts만 메모리에서 재구성한다. 브라우저에서는 원본 ZIP+풀린 파일+최종 ZIP 전체를 동시에 메모리에 두지 않는다.
4. 사이트 main.ts의 OPFS 지속 경로는 `/nostalgist/persistent`, 저장 설정은 `/nostalgist/persistent/saves/mkxp-z`이며 코어가 그 아래 게임별 하위 디렉터리를 추가한다. 사용자 게임 파일과 세이브를 구분하고, 재가져오기 시 세이브를 지우지 않는다. 실제 경로는 코어 mount 로그로 확인한다.
5. 원본/결과 묶음·WASM·임시 파일이 함께 남으면 기기 저장 공간 부담이 크다. 약 421MiB 결과물 외 중복 파일·캐시 공간, OPFS quota와 중단 복구를 설계한다. 저장 공간 부족을 실제 iPhone에서 시험한다.
6. 실행기·패치·글꼴의 오프라인 캐시, COOP/COEP 및 SharedArrayBuffer, AudioWorklet/OPFS 지원은 Safari/PWA 실기로 확인한다. 가상 패드와 8BitDo 연결/재연결도 다음 단계이며 이번에는 구현하지 않았다.

사이트 main.ts의 URL/해시 기반 캐시 때문에 새 묶음을 덮어써도 옛 게임을 읽을 수 있다. 새 크기/해시 반영과 게임 캐시만 무효화하는 절차를 `REQUESTS.md` 최우선 항목으로 적었다. 전체 사이트 데이터를 지우면 저장 시험이 무의미해진다.

오프라인 산출물은 준비되었고, phase1 플레이 검증은 Claude의 다음 시험을 기다린다. 다음 단계 작업은 시작하지 않았다.
