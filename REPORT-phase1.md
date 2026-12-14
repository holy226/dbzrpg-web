# phase1 보고서 — 웹 패치 및 시험 묶음

## 최신 보완: 5회차 인코딩 오류 (이 절이 아래 과거 기록보다 우선)

- Claude의 run3/t45.png에서 한글 타이틀 표시를 확인했다는 피드백을 받았다. run5.txt의 다음 오류는 148번 62행 include?의 UTF-8/ASCII-8BIT 충돌이다. 결정은 z, 취소는 x다.
- 코어 binding-sandbox/sandbox.h:97 및 binding-sandbox.cpp:1008을 확인했다. Ruby 1.8 구문 호환 모드에서는 코어의 Marshal UTF-8 보정을 건너뛴다. 같은 파일 407행 이후 load_data도 Marshal.load를 호출한다.
- patches/encoding.rb를 Web/encoding.rb로 묶고 preloadScript로 먼저 실행하도록 했다. 기존 Marshal.load 콜백을 감싸 유효한 UTF-8 바이트열인 ASCII-8BIT 문자열만 태그를 바꾼다. 바이트 자체와 잘못된 UTF-8 바이너리는 보존한다. Marshal.restore도 같은 경로를 사용하며 기존 사용자 콜백을 유지한다.
- 시작 검사에 한글/일본어 include?, 공유·순환 참조, 바이너리 바이트, restore 콜백 보존을 넣었다. 이 새 Ruby 검사의 코어 실행은 아직 미확인이다. 파일 읽기와 String 연산 전체를 무조건 덮어쓰거나 CP949/SJIS를 추정 변환하지 않는다.
- 최신 묶음은 local/runner/aeth/aetherion.mkxpz, 441,420,959바이트, SHA-256 14b228ed029d34185a0d09bc76192eb7388670de03e99b003d7b836d03919db6, ZIP 1,247항목이다. 175개 스크립트와 새 preload 파일을 포함한다.
- Python 시험 14개와 ZIP CRC/패치 일치/원본 보호 해시 검사가 통과했다. 증거: local/logs/phase1-build.json, phase1-tests.txt, phase1-verification.json.
- 요청된 하네스를 직접 실행했으나 Chrome 시작이 spawn EPERM으로 실패했다. 증거: local/logs/run6-harness-error.txt. run6/console.txt는 빈 파일이므로 게임 실행 증거가 아니다.
- 별도 Chrome 실행에서는 PID만 반환되고 CDP 연결 시 ECONNREFUSED였으며 프로세스가 남지 않았다. 후속 실행은 자동 승인 검토가 blocked by policy로 거부했다. 브라우저 도구도 browser access host unavailable, browsers=[]를 반환했다. 사용자 보안 승인창은 조작하지 않았다.
- tools/harness.mjs에 선택적 HARNESS_CDP_URL 연결을 추가했다. 기본 launch 동작은 유지한다. 전용 시험 Chrome만 연결해야 하며 종료 때 browser.close를 호출한다.
- 비동기 질문으로 Claude 측 하네스 실행 또는 접근 가능한 전용 CDP 주소를 요청했다. 타이틀 → 처음부터 → 오프닝 → 필드 이동 목표는 아직 미달성이다. 새 패치의 실제 해결 여부와 다음 예외를 확인하려면 실행 환경 또는 새 로그가 필요하다.


2026-12-15. 요청된 오프라인 작업을 수행하고 이 단계에서 멈춘다. **PC 브라우저에서 플레이 가능하다는 목표는 아직 검증되지 않았다.** 브라우저·루비 실행 검증은 Claude에게 `REQUESTS.md`로 인계한다.

## 2회차 시험 후 보완 — 글꼴 로드 경로 오류

입력 증거: `local/feedback/run2.txt`. Claude는 7c33250을 이미 커밋했다고 전달했다. Codex는 git을 실행하지 않았다.

**원인:** 앞선 패치에서 SFNT 별칭을 실제 family로 잘못 지정했다. `SDLError`는 이 libretro 분기에서 FreeType 실패에도 사용하는 예외 이름이며, SDL_ttf가 직접 로드했다는 뜻은 아니다.

1. `src/display/font.cpp:350` 이후 등록은 FreeType `family_name`에 regular/other 경로를 저장한다. Galmuri11.ttf의 해당 이름은 `Galmuri11`이다.
2. SFNT name ID 1인 `Galmuri11 Regular`에는 sfnt_regular만 등록된다. name ID 16과 로컬 FreeType이 돌려주는 family는 `Galmuri11`이다.
3. `FontSet::operator->`(약 105행)와 `fontPresent`(919행)는 sfnt_regular까지 인정한다. 따라서 기존 `Font.exist?`는 true였다.
4. `getFont`의 MKXPZ_RETRO 분기(약 776행)는 operator->와 달리 regular/other만 읽는다. SFNT 전용 별칭에는 두 경로가 없어 빈 경로를 ftOpenFile에 넘기고, 785행의 `failed to load font`로 끝난다. 비-libretro 분기는 operator->를 쓰므로 같은 소스 안에서도 동작이 다르다.
5. Sprite_Timer는 Arial/32로 00:00을 그린다. 기존 `Arial>Galmuri11 Regular` 매핑이 이 실패 경로로 연결했다. 크기 32나 bold 자체가 원인이라는 증거는 없고, FreeType은 로컬에서 같은 파일을 32px로 정상 렌더링했다.

**수정:** `Font.default_name`과 모든 fontSub 대상을 `Galmuri11`로 변경했다. 이전 별칭 `Galmuri11 Regular`와 원본 Ume의 SFNT 별칭 `Ume Gothic`도 Galmuri11로 매핑하여 같은 빈 경로 문제를 예방한다. 글꼴 파일이나 코어 바이너리는 변경하지 않았다.

**추가 예방:** 시작 시 단순 exist? 외에 임시 Bitmap으로 실제 draw_text를 실행한다. Galmuri11/Arial/Galmuri11 Regular/Ume Gothic × 크기 17/17.5/18/20/22/24/32 × bold/italic 조합을 검사하고 임시 Bitmap을 해제한다. 게임 기본 크기와 레이아웃은 바꾸지 않는다. 이 검사는 같은 오류를 숨기지 않고 Main 이전의 명확한 로그로 드러낸다. 새 런타임 검사는 아직 WASM에서 실행하지 않았다.

**오프라인 증거:**

- 추가 회귀 시험은 기존 기본 family가 FreeType family와 다르므로 실패하는 것을 먼저 확인한 뒤 수정했다.
- Pillow/FreeType에서 실제 family `Galmuri11`, style `Regular`를 확인하고 17/18/20/22/24/32px의 00:00 래스터 생성에 성공했다. `local/logs/phase1-run2-font-diagnosis.json`.
- 전체 시험 **13개 통과**. `local/logs/phase1-tests.txt`. 새 글꼴 시험에는 설치되어 있던 Pillow를 사용하며 묶음 생성 도구 자체는 표준 라이브러리만 사용한다.
- 수정 묶음 재생성 및 SHA/CRC/175개 Scripts/패치 일치/보호 입력 해시 보존 통과. `local/logs/phase1-build.json`, `phase1-verification.json`.
- 최신 묶음: **441,418,861바이트**, SHA-256 **e7389a3388c014a2bbc4119e2c22c363b2daa581140c791e9b289fb4c6e563f5**.
- 로컬 FreeType 검사와 소스 추적은 WASM 실행 검증을 대신하지 않는다. 타이틀·대사·조작·저장·음악은 여전히 미확인이다. run2의 저장 경로는 `/nostalgist/persistent/saves/mkxp-z/mkxp-z/mkxp-z/Saves/DBZRPG-KO-Web-v1-`였으며 제목은 바꾸지 않아 이 경로를 유지한다.

`REQUESTS.md`에 새 캐시 메타데이터와 run3 시험 절차를 기록했다. 아래 최초 기록의 10개 시험은 이전 버전의 기록이다. 현재 상태는 이 보완 기록과 위 결과물 표를 기준으로 한다.

## 결과물

| 항목 | 경로/결과 |
|---|---|
| 시험 묶음 | `local/runner/aeth/aetherion.mkxpz` |
| 크기 | 441,418,861바이트 (약 421MiB) |
| SHA-256 | `e7389a3388c014a2bbc4119e2c22c363b2daa581140c791e9b289fb4c6e563f5` |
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
| 한글 미포함 UmePlus | Font.default_name 및 fontSub를 FreeType family인 Galmuri11로 지정. 원래 글꼴 크기는 유지한다. |

Bitmap의 blur 반경/특수 합성/색조는 원래 DLL과 동등하지 않다. 마스크·모자이크·주소 접근·PNG 출력 등 호출이 확인되지 않은 확장 API는 구현하지 않았다. 필요하면 런타임 예외와 호출부를 근거로 추가해야 한다. 색 변경과 픽셀 직렬화는 Ruby 픽셀 순회이므로 큰 이미지에서 성능 위험이 있다.

## 글꼴

Galmuri v2.40.4 제공본을 선택하고 파일/동봉 OFL을 수정 없이 복사했다. SFNT legacy family는 **Galmuri11 Regular**, FreeType family는 **Galmuri11**이다. 처음에는 legacy 이름을 사용했으나 2회차 시험에서 실제 로딩 경로의 차이를 발견해 Galmuri11로 수정했다. 출처는 `vendor/fonts/README.md`에 적었다.

오프라인 글꼴 검사에서 한글 완성형 11,172자와 한글 메뉴/일본어 가나 표본 포함을 확인했다. Neo둥근모 v1.601은 가나 표본 10자를 포함하지 않아 최종 선택에서 제외했다. 모든 일본어 한자나 실제 게임 화면의 폭까지 보장하는 검사는 아니다. 증거: `local/logs/phase1-font.json`. 인터넷 릴리스 진위/해시는 Claude 확인 요청 사항이다.

## 최초 인계 시 확인한 것 (최신 결과는 2회차 보완 기록 참조)

- `python tools/phase1_build.py`: 생성 및 ZIP CRC 검사 통과. 원본/한글판 INI·archive와 보존 묶음의 해시 일치. 증거 `local/logs/phase1-build.json`.
- `python tools/phase1_verify.py`: Python 시험 10개 통과, 최종 묶음 SHA/CRC·패치 원문 일치·실행 파일/DLL 0개·스크립트 경로 확인. 증거 `local/logs/phase1-tests.txt`, `local/logs/phase1-verification.json`.
- 시험 범위: Marshal 고정 바이트/정수 경계/참조·문자열 속성/잘린 입력 거부, RGSSAD 복호화 벡터, 경로 탈출 거부, 원본/기존 묶음 덮어쓰기 방지, CP949 INI 생성, 스크립트 교체/나머지 보존.
- 도구 구현 전 시험은 모듈 부재로 실패했다. 처음 임시 폴더 방식은 이 환경의 접근 거부로 실패하여 고정 local/work-phase1 시험 경로로 바꾼 뒤 통과했다. 추가한 원본 덮어쓰기 방지 시험도 기능 부재 실패 후 구현해 통과했다.

## 최초 인계 시 미확인 항목 (2회차 결과로 일부 갱신)

| 항목 | 상태/필요한 증거 |
|---|---|
| 루비 문법·코어 실행 | 이전 묶음은 Claude의 run2에서 패치 로드와 INI를 통과했다. 새 폰트 패치의 코어 실행은 미확인이다. |
| 타이틀/첫 대사/첫 조작 | 브라우저 미실행. `local/shots/phase1-*.png`는 새로 생성하지 않았다. |
| 콘솔 오류 해결 | run2에서 기존 INI 오류를 지나고 폰트 검사까지 도달했다. draw_text 실패를 수정했으며 수정본의 런타임 해결은 미확인. |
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
