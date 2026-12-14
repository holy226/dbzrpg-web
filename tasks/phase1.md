# 2단계(phase1): 한글판을 PC 브라우저에서 실제로 플레이 가능하게

먼저 `AGENTS.md`를 읽어라.

## 역할 분담 (중요)
너(Codex)의 실행 환경은 격리되어 있어 **인터넷 다운로드, 브라우저 실행, git 쓰기가 막혀 있다.** 그래서:
- 너는 패치 코드·묶음 생성 도구·문서를 만들고, 시험용 묶음 파일을 만든다(오프라인으로 가능한 일 전부).
- 브라우저 시험, 인터넷에서 받을 것, 커밋은 **지휘자 Claude가 한다.** 필요한 것은 `REQUESTS.md`에 정확히 적어라.
- 시험 결과는 Claude가 `local/feedback/`에 넣어 준다. 다음 실행 때 거기를 먼저 읽어라.

## 지금까지 확인된 사실 (지휘자 Claude가 직접 확인함)
- 실행기: mkxp-z libretro Emscripten (Nostalgist.js 판). 출처 https://white-axe.github.io/mkxp-z-libretro-emscripten/nostalgist-aetherion/ , 소스 저장소 https://github.com/white-axe/mkxp-z-libretro-emscripten (Unlicense, 하위 모듈에 mkxp-z·nostalgist·retroarch). 받은 파일은 `local/runner/aeth/`에 있다(mkxp-z_libretro.js/.wasm, 빌드된 index·assets). 코어 버전 로그: mkxp-z 2.4.2/5f9bf61, RetroArch 1.22.2.
- 시험 방법: `python -m http.server 8790 --bind 127.0.0.1 -d local/runner/aeth` 후 http://localhost:8790/ 열고 가운데 재생 버튼 클릭. 이 시연 페이지는 같은 폴더의 `aetherion.mkxpz`를 게임으로 읽는다. 지금 그 자리에 **한글판 묶음**이 들어 있다(= `local/runner/dbzrpg-ko.mkxpz`와 같음). 일본어 원본 묶음은 `local/runner/orig-jp.mkxpz`.
- 한글판 = 원본 게임 + `local/kopatch/Game.rgss2a`, `local/kopatch/Game.ini`(비밀번호 풀어 둠, 제목은 CP949 한글이라 코어가 "Could not find Game.Title"이라고 함).
- **결과: 스크립트 174개 전부 문법 오류 없이 로드됨**(경고만 있음). 그러나 `147_Ini_File`에서 `FileTest.exist?("game.ini")`가 실패해 "iniファイルが見つかりません" 메시지 후 종료. 원인: 웹 파일시스템은 대소문자 구분(실제 파일은 `Game.ini`), 그리고 읽기·쓰기는 `Win32API('kernel32','GetPrivateProfileStringA'/'WritePrivateProfileStringA')`.
- 윈도 전용 의존 스크립트: `146_EasyConv`(MultiByteToWideChar/WideCharToMultiByte로 UTF-8↔SJIS 변환), `147_Ini_File`, `150_Hn_Rg_Bitmap`(hn_rg_bitmap.dll: blur·change_tone·blend_blt·get_pixel 등, 사용처는 blur 1곳·change_tone 5곳·blend_blt 1곳·get_pixel 3곳), `169_HnDebugWindow`(디버그 창). ini를 쓰는 곳: 092_Scene_File, 129_AutoSave, 148_오프닝, 149_ExMenu_IncreaseSaveFile, 172_Main.
- 글꼴: 한글판은 기본 글꼴(게임 동봉 `Fonts/umeplus-gothic.ttf`, 한글 없음)을 쓴다. 윈도는 시스템 대체 글꼴로 한글을 그렸을 것. 웹에서는 한글이 깨질 가능성이 높다.
- 분석용으로 원본 스크립트를 풀어 둔 곳(읽기 전용 참고): `D:\격신프리저2\dbzrpg\x\scripts\` (일본어 원본). 한글판 스크립트는 `local/kopatch/Game.rgss2a`에서 직접 꺼내 써라(RGSSAD v1, 키 0xDEADCAFE, 키 갱신 k*7+3; Scripts.rvdata = Ruby Marshal [[id,name,zlib(src)],...]).

## 할 일
1. 원본 파일을 고치지 않고 **웹 실행용 패치 계층**을 만든다. 권장 방식(더 나은 방법이 있으면 근거와 함께 바꿔도 됨):
   - mkxp-z 설정(`mkxp.json`의 `preloadScript` 등, 코어 문서·소스로 지원 여부 확인)이나, 묶음을 만들 때 `Game.ini`의 `Scripts=`를 우리가 만든 느슨한 `Data/ScriptsWeb.rvdata`로 바꾸는 방식.
   - 패치 내용: Win32API 의존 4개를 순수 루비 구현으로 대체(ini 읽기·쓰기는 대소문자 무시하고 실제 `Game.ini` 또는 별도 설정 파일 사용, EasyConv는 문자 변환을 그대로 통과 또는 필요한 범위만, Hn_Rg_Bitmap은 RGSS2 Bitmap API로 대체(blur·hue/tone 등) 하거나 영향이 작으면 무해한 대체), 디버그 창은 무시.
   - 한글 글꼴: 무료(OFL 등) 한글 도트/고딕 글꼴을 고르고(예: Galmuri, Neo둥근모 등 — 라이선스 확인·출처 기록), mkxp-z의 글꼴 대체(`fontSub` 등) 또는 `Font.default_name` 패치로 한글이 제대로 보이게 한다. 원래 화면 배치가 깨지지 않게 크기를 맞춘다.
2. 묶음 생성 도구(`tools/`)를 만든다: 원본 게임 폴더 + 한글 패치 + 우리 패치 → 무압축 `.mkxpz`. 이 도구는 나중에 아이폰 앱 안(브라우저)에서도 같은 일을 해야 하므로 **JS로도 옮기기 쉬운 단순한 방식**을 택하고, 그 설계를 보고서에 적는다.
3. (Claude가 수행) 브라우저로 http://localhost:8790/ 을 열어 재생 버튼을 누르고, **타이틀 화면 → 처음부터 → 첫 대사/첫 조작 장면**까지 진행하며 스크린숏을 `local/shots/phase1-*.png`로 남긴다. 키 입력은 RetroArch 기본 키(방향키, X/Z/Enter 등 — 실제로 무엇이 결정·취소인지 확인해 기록).
4. 콘솔 오류(특히 `[mkxp-z msgbox]`, 루비 예외)를 모두 기록하고 고친다. 고칠 때마다 다시 실행해 확인한다.
5. 저장: 게임 안에서 저장 → 새로고침 → 불러오기가 되는지(OPFS 영속 저장) 확인한다.
6. 소리: ogg·mid가 나는지 확인한다(헤드리스에선 오디오 컨텍스트 상태·오류 로그로 판단). MIDI가 안 나면 원인과 대안(사운드폰트 등)을 적는다.

## 산출물
- `patches/`(우리가 쓴 루비 패치), `tools/`(묶음 생성), 글꼴은 `vendor/fonts/`에 라이선스 파일과 함께(OFL이면 커밋 가능).
- `REPORT-phase1.md`: 무엇이 되고 무엇이 안 되는지(증거 스크린숏 경로), 고친 오류 목록, 남은 문제, 아이폰 앱(PWA) 단계에 대한 제안(파일 넣기 방식, 저장 위치, 메모리).
- 시험용 묶음: `local/runner/aeth/aetherion.mkxpz`에 덮어써 두면 Claude가 바로 시험한다(원본 한글판 묶음 `local/runner/dbzrpg-ko.mkxpz`는 그대로 둘 것).
- 커밋은 Claude가 한다.

## 진행 원칙
- 한 문제에 1시간 넘게 진전이 없으면 다른 방법을 시도하고, 그래도 안 되면 보고서에 적고 다음 문제로 넘어간다. 전부 막혀야만 멈춘다.
- 원본 일본어/한글 스크립트 전문을 저장소에 복사하지 않는다(패치는 우리가 새로 쓴 코드만).
