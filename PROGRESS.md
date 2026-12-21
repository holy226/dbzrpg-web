# 진행 기록

## 2026-12-16 — QA3 조사·수정 및 인계

- 새 patches/text_refinements.rb로 16px/8px 연속 숫자를 칸 전체 오른쪽에 조판하고 한자를 굵게 그린다. 실제 코어에서 80 내부 빈 열 9→1px, 神 표시 픽셀 317→451개 확인. 폰트·반투명·24자 수명 검사 통과.
- 카드 문자 change_tone의 저해상도 재착색 경로를 찾아 매핑된 $tec_mozi 조합만 Noto로 재착색한다. 전각 공백 포함, 문자 이름·수량·無限의 전후 개선 확인. 일반 그림·추가 그리기는 기존 경로로 보존한다. 앱·Python preload 등록, DISPLAY_PROFILE 유지. 번들 이전 필요.
- 정상 WP_FRAME/WP_RESET은 내부 성능 값만 갱신한다. 450샘플 뒤 오류 기록 보존 회귀시험 통과.
- 무음 공유 Chrome의 독립 context, 포트 8824에서 12개 화면 전후 24장(캔버스 1280×960), 숫자·한자·재착색·창 경계·세이브 SHA256 보존 검사 통과. 증거: local/feedback/qa3/assertions.json, result.json, console.txt, routes.json, compare-*.png.
- 가운데 정렬 이름 8칸과 얼굴 옆 대화·선택지·전투 메시지도 첫 글자 픽셀을 판정했다. 왼쪽·위쪽 경계 밖 픽셀 0. 사용자 잘림 증상은 미재현이며 해결 판정하지 않는다. 스크롤 전환 전체·특수 카드 연출 전체·스카우터 Sprite 자간은 남은 범위다.
- 앱 21파일 157시험, Python 24시험, typecheck/build 및 실제 코어 판정기 통과. 독립 검토 지적 4건을 반영하고 재검토·실제 재실행 완료. REPORT-qa3.md에 준비 이벤트 제외·시험 문구·데미지 호출 등 계측 제한을 명시했다.
- 원본 자료 읽기 전용·게임 자산 local 격리, 커밋/push/배포 없음. 지휘자에게 미커밋 인계하고 다음 단계는 진행하지 않는다.

## phase0 — 2026-12-15

- using-superpowers와 verification-before-completion 스킬을 적용했다.
- 기존 .gitignore를 유지하고 게임 자료 및 대용량 산출물 제외를 git check-ignore로 확인했다.
- tools/phase0_extract.py로 local/game/에 원본 파일 1,250개를 추출했다. 일본어 이름 판독, CRC 검사, 추출 후 바이트 비교를 수행했다. Game.rgss2a는 원래 위치에 유지했다.
- 증거: local/logs/phase0-extraction.json, local/logs/phase0-environment.json.
- mkxp-z libretro Emscripten을 우선 후보로 조사했다. 출처: https://github.com/white-axe/mkxp-z-libretro-emscripten 및 https://docs.libretro.com/library/mkxp-z/ . 웹 조회의 코어 축약 커밋 5cd3203, 공식 문서의 코어 라이선스 GPLv2. 바이너리 버전·사이트 종속물 라이선스는 미확정이다.
- pulsejet/mkxp-web는 mruby 웹 경로가 RGSS1 전용이므로 후순위다. 출처: https://github.com/pulsejet/mkxp-web . 다운로드하지 않아 커밋 미고정. README 라이선스 설명은 GPLv2+다.
- 받은 외부 코드·바이너리는 없다. HTTPS 다운로드가 WinError 10013으로 실패했다. 기본 명령 도구의 시작 오류는 Node 자식 프로세스로 대체했다. 로컬 서버 바인딩은 성공했다.
- 타이틀·첫 장면·스크린숏·게임 오류는 미확인. 원본 스크립트 수정과 루비 패치는 하지 않았다. 게임 실행 파일·DLL도 실행하지 않았다.
- REPORT-phase0.md에 결과와 재개 조건을 기록했다. phase0 목표는 미달성 상태이며 다음 단계는 진행하지 않는다.

- 최종 추출 재실행 성공. git add는 .git/index.lock Permission denied로 실패하여 커밋하지 못했다. 증거: local/logs/phase0-final-verification.json.

## phase1 — 2026-12-15 (오프라인 산출물 준비, 브라우저 검증 대기)

- tasks/phase1.md, local/feedback/run1.txt와 제공된 코어/사이트 소스를 읽었다. 인터넷·브라우저·git은 실행하지 않았다.
- 한글판 archive에서 Scripts.rvdata 174개를 직접 조사했다. 원문은 local/work-phase1/ko-scripts 아래에만 두었다.
- patches/의 새 Ruby 코드로 146/147/150/169를 교체하고 Main 직전에 글꼴 패치를 넣는 tools/phase1_build.py를 구현했다. 총 175개, 나머지 170개는 원래 압축 본문까지 보존한다.
- INI는 실제 Game.ini 읽기 + WebSettings.ini 설정 쓰기로 분리했다. 생성 묶음만 UTF-8 INI/안정적인 ASCII 제목을 사용한다. 원본은 변경하지 않았다.
- Galmuri11 v2.40.4 제공본과 OFL을 vendor/fonts에 복사했다. 한글 11,172자 및 일본어 가나 표본을 포함함을 메타데이터로 확인했다. Neo둥근모는 가나 누락으로 제외했다. 증거 local/logs/phase1-font.json.
- 시험 묶음 local/runner/aeth/aetherion.mkxpz 생성: 441,418,422바이트, SHA-256 787fe9c2a86ec1cbf06ef1fba6ef76774c7e3d27dd86fa74235f6b62f10093df. 무압축 ZIP 1,246항목 CRC 검사 통과.
- 생성 전후 원본/한글판 INI·archive와 local/runner/dbzrpg-ko.mkxpz 해시 동일. 증거 local/logs/phase1-build.json.
- Python 시험 10개와 최종 묶음 검사 통과. 증거 local/logs/phase1-tests.txt, local/logs/phase1-verification.json. Ruby 실행/화면/저장/소리는 미확인이다.
- 초기 임시 폴더 시험은 접근 제한으로 실패했고 접근 가능한 고정 local/work-phase1 경로로 수정한 뒤 통과했다.
- REQUESTS.md에 게임 캐시 갱신, 브라우저 타이틀/첫 대사/조작/저장/음악 시험, Ruby 문법 검사, 글꼴 출처와 git 검토를 요청했다.
- REPORT-phase1.md 작성 후 멈춘다. phase1 플레이 목표 달성은 아직 주장하지 않으며 다음 단계는 시작하지 않는다.

### phase1 — 2회차 피드백 반영

- local/feedback/run2.txt를 읽었다. 기존 INI/Bitmap/Font 존재 검사는 통과했지만 Sprite_Timer의 Arial 32 draw_text에서 failed to load font로 종료됐다. 실제 브라우저 결과는 Claude의 증거다.
- 원인: 코어 fontPresent는 SFNT 별칭을 인정하지만 MKXPZ_RETRO getFont는 FreeType family의 regular/other 경로만 읽는다. Galmuri11 Regular에는 sfnt_regular만 있고 실제 family는 Galmuri11이므로 경로가 비었다. 앞선 패치의 별칭 선택이 잘못됐다.
- default/fontSub를 Galmuri11로 수정하고 Galmuri11 Regular 및 Ume Gothic도 매핑해 같은 별칭 오류를 예방했다. 시작 시 실제 Bitmap.draw_text로 이름 4개/크기 7개/bold·italic 조합을 검사하도록 추가했다.
- Pillow/FreeType 실제 family와 17/18/20/22/24/32px 래스터 생성을 확인했다. 증거 local/logs/phase1-run2-font-diagnosis.json. 코어 WASM 재시험은 아직 안 했다.
- 회귀 시험에서 이전 기본 family 불일치 실패를 확인한 뒤 수정했고 전체 13개 시험 통과. 증거 local/logs/phase1-tests.txt.
- 시험 묶음 재생성: 441,418,861바이트, SHA-256 e7389a3388c014a2bbc4119e2c22c363b2daa581140c791e9b289fb4c6e563f5. ZIP CRC/패치 일치/원본 보호 해시 통과. 증거 local/logs/phase1-build.json, phase1-verification.json.
- REPORT-phase1.md 및 REQUESTS.md를 새 묶음/run3 절차로 갱신했다. 사용자 전달 커밋 7c33250은 git으로 조회하거나 변경하지 않았다. 인터넷/브라우저/git 사용 없이 이번 보완에서 멈춘다.

## phase1 — 5회차 인코딩 보완

- run5.txt와 코어를 조사해 Ruby 1.8 호환 모드의 Marshal 문자열 보정 생략을 확인했다. patches/encoding.rb preload로 load/restore를 공통 보정했다.
- 묶음 441,420,959바이트, SHA-256 14b228ed029d34185a0d09bc76192eb7388670de03e99b003d7b836d03919db6. 오프라인 14개 시험 및 ZIP/원본 보존 검사 통과.
- 직접 브라우저 시험은 Chrome spawn EPERM 및 자동 승인 검토 차단으로 시작하지 못했다. local/logs/run6-harness-error.txt가 증거다. run6의 빈 콘솔은 실행 증거가 아니다.
- 하네스의 선택적 전용 CDP 연결 옵션을 추가했다. 새 로그 또는 연결 가능한 시험 환경을 요청했다. 새 패치 런타임과 필드 이동은 아직 미확인이다.

## phase1 — CDP 직접 시험 및 필드 이동 검증 완료

- run6.txt를 읽고 제공된 CDP Chrome(127.0.0.1:9222)에 직접 연결했다. 이전 실행 차단은 해소됐다.
- run7 진단에서 include? 수신자는 UTF-8, 리터럴 인수는 ASCII-8BIT이며 바이트가 같음을 확인했다. load_data 우회 문제가 아니었다. 코어의 풀린 소스가 바이너리 태그로 eval되는 경로를 확인했다.
- encoding.rb preload에서 $RGSS_SCRIPTS의 평가 소스를 UTF-8로 지정했다. 소스 바이트와 줄 번호, Ruby 1.8 구문 호환은 유지했다. Marshal 보정도 유지했다. 임시 include? 진단 래퍼는 제거했다.
- run8에서 타이틀/오프닝을 통과했다. run10은 필드에 도착했지만 이동 확정 후 Field_Main:649의 prec_i 누락으로 종료됐다.
- legacy_numeric.rb로 Numeric#prec_i/prec_f를 복원했다. 소스 텍스트 기준 관련 표기 393건(주석 포함)을 개별 치환하지 않고 공통 처리한다.
- 최종 run11에서 타이틀 → 게임스타트 → 오프닝 → 필드 목적지 선택 → 캐릭터 이동 확정을 직접 확인했다. 이동 후 추가 10초 대기까지 Ruby 예외/msgbox/terminating 0건, summary ended=false. 증거 local/feedback/run11/a01.png, a07.png, field-before.png, field-after-move.png, field-final.png 및 console.txt.
- 최종 묶음 441,422,259바이트, SHA-256 46dfe805c366c7bfa1ccdca0b0c9576e7bbc67802e6e3cc7ac8a321e7d8e27c9. ZIP 1,248항목. 원본 보호 해시와 170개 미교체 스크립트 보존 검증, 전체 Python 시험 14개 통과.
- 증거 요약 local/logs/phase1-browser-verification.json, phase1-build.json, phase1-verification.json, phase1-tests.txt. 재현 입력 tools/steps-phase1-field.json.
- 대화식 하네스 종료 대기를 보완하고 별도 harness-cleanup-check 시험은 종료 코드 0을 확인했다. run11은 요약 작성 뒤 남은 자신의 Node 프로세스만 정리했다.
- REPORT-phase1.md와 REQUESTS.md를 최신 완료 상태로 갱신했다. 저장/소리/iPhone/PWA/전투 전체는 미검증이며 다음 단계는 시작하지 않는다. 커밋은 Claude가 한다.


## phase2 — PWA 구현 및 브라우저 검증, 정상 암호 ZIP 시험 대기

- tasks/phase2.md와 phase1 보고서/feedback을 읽고 app/에 Vite + TypeScript PWA를 구현했다. Nostalgist 0.20.2와 제공 코어를 사용했다. 패키지 설치·게임 EXE/DLL 실행·커밋·배포는 하지 않았다.
- Worker에서 ZIP/ZipCrypto/deflate/CRC, RGSSAD Scripts 추출, phase1 Marshal/패치를 JS로 처리한다. 원본 외부 리소스와 한글 archive/INI를 조합한다. 133MB archive는 OPFS 임시 파일로 스트리밍하고 출력은 1MiB 단위로 기록한다.
- OPFS/IndexedDB 저장과 성공한 가져오기만 활성화하는 흐름, 터치 패드/표준 Gamepad API, 세이브 ZIP 내보내기/복원, 단일 COOP/COEP+오프라인 SW, 상대 경로 빌드와 아이콘/라이선스를 추가했다.
- 단위 시험 15개와 기존 phase1 Python 시험 14개 통과. 실제 Chrome OPFS/IndexedDB 시험 9개, SW 업데이트 시험 통과. 증거: local/feedback/phase2/storage-tests.json, sw-update-tests.json.
- 실제 원본 ZIP + 암호를 제거한 별도 시험 패치 ZIP으로 앱 안 묶음 생성을 시험했다. 첫 결과는 1248항목 CRC 통과, phase1과 게임 리소스/파일 이름 일치. 증거: local/feedback/phase2-converter/bundle-verification.json. 원래 암호 패치의 잘못된 암호 거부도 확인했다(import-password-error.json/.png). 정상 암호 시험을 대신하지 않는다.
- 제공 mkxpz를 앱에서 넣고 390×844 터치 화면으로 타이틀→오프닝→필드→게임 메뉴→저장을 확인했다. 실제 Save1.rvdata와 WebSettings.ini 백업 CRC·SHA-256 확인. 증거: local/feedback/phase2-final/final-saved.png, save-backup-verification.json.
- 새 실행에 백업을 복원하고 네트워크를 끈 채 다시 열어 저장 슬롯→줄거리→필드를 불러왔다. 재백업 파일 해시 일치. 최종 수명 주기 로그에 pageerror/Aborted/memory access 오류가 없다. 증거: local/feedback/phase2-lifecycle/offline-title-menu2.png, offline-field-settled.png, verification.json, browser-console.txt.
- 코어의 C pause 호출 및 런타임 종료 문제를 JS 메인 루프 제어와 noExitRuntime으로 수정했다. WasmFS에 없는 syncfs 호출을 제거했다. 복원 뒤 이전 세이브 덮어쓰기, SW 업데이트 중 구 Worker 캐시 손실도 회귀 시험으로 수정했다. Worker 임시 파일 정리는 종료 알림 전에 마친다.
- 대사 앞 물음표는 Map007 원문 U+FF1F(전각 물음표)였고 글꼴에도 있다. 정체불명 화자 표기를 보존했다. 증거: local/feedback/phase2/glyph-source.json.
- 시연 사이트 Unlicense와 mkxp-z GPL-2.0-or-later를 구분해 고지했다. 배포 전 전체 실행기 종속성 고지/대응 소스 검토는 Claude에게 남겼다.
- app/public/의 게임 파일 없음과 local/node_modules/dist git 제외를 확인했다. 기존 미추적 .claude/는 수정하지 않았다.
- KO_PATCH_PW가 프로세스/사용자/시스템 환경에 없어 원래 암호 ZIP의 정상 비밀번호 전체 흐름은 미완료다. 실제 iPhone/8BitDo/브라우저 프로세스 재시작/강제 종료도 미확인이다. REQUESTS.md와 REPORT-phase2.md에 분리해 기록하고 이 단계에서 멈춘다.

## phase3 — 아이폰 검은 화면 진단 (2026-12-15)

- local/feedback/iphone1.txt를 읽고 app/에 최근 400줄 진단 수집, 환경 검사, 접이식 기록/복사, 화면 상단 로딩 단계·오류·20초 무출력 경고를 추가했다. 실행기 print/printErr와 전역 예외를 수집하며 늦은 정상 출력 때 지연 경고만 해제한다.
- 별도 워커에서 OPFS 동기 핸들 쓰기·flush·읽기를 실제 검사한다. 실패/5초 시간 초과 시 메모리 실행으로 대체하고 이유와 메모리 부담을 기록한다. 기존 세이브 복원/기존 저장소로의 주기 기록 경로를 유지했다.
- site/nostalgist, mkxp-z libretro/그래픽 선택, 제공 실행기의 OPFS·공유 WASM 메모리·pthread 코드를 조사했다. 아이폰 원인은 미확정이다. 제공 JS에서 확인한 Wake Lock Promise 거절 누락은 실제 실패 시험 뒤 수정했다.
- 최종 형 검사, 단위 26개, app 빌드 통과. 증거: local/feedback/phase3/typecheck.txt, unit-tests.txt, build.txt.
- CDP 127.0.0.1:9222 HeadlessChrome 158, 390×844에서 시작 화면/환경/펼치기/실제 복사/전역 로그·예외/400줄 제한, 실제 게임 OPFS 실행과 오프닝 렌더링을 확인했다. 최종 pageErrors=[], runnerNotice 빈 문자열. 증거: verification.json, diagnostics-mobile.png, error-mobile.png, game-mobile.png, runner-log.txt.
- WASM 다운로드 지연을 주어 20초 무출력 경고를 확인했고, 복사 권한 거절 시 수동 선택 유지도 확인했다. 증거: failure-verification.json, timeout-mobile.png, timeout-log.txt. 재현 스크립트는 local/feedback/phase3/check.mjs와 failure-check.mjs.
- 반복 실행 중 한 번 WASM memory access out of bounds가 발생했고 진단에 표시됐다. 실패 증거는 local/feedback/phase3/runtime-error/에 보존했다. 서비스워커 제어 페이지 reload 탐색 대기도 초기 시험에서 시간 초과가 났다. 둘 다 원인 미확정이며 REPORT-phase3.md에 한계와 함께 기록했다.
- 읽기 전용 별도 코드 검토 완료. 게임 자료는 local/에만 있으며 git ls-files local 결과 없음, local/과 app/dist 무시 확인. 기존 .claude/와 tools/_live.mjs는 수정하지 않았다. 게임 EXE/DLL 실행, 커밋, 푸시, 배포는 하지 않았다.
- REPORT-phase3.md를 작성했다. 실제 아이폰 수정판 진단 기록, Safari 메모리/워커 제약, 장시간 안정성은 미확인이다. 이 단계에서 멈추고 Claude의 검토를 기다린다.

## phase4 — 화면 확대와 로딩 측정 (2026-12-15)

- iphone2.txt를 읽고 플레이 중 제목·상태·안내를 숨겼다. 세로 게임 390×292.5/아래 큰 패드, 가로 게임 520×390/좌우 패드, safe-area, pixelated, 작은 저장·소리·진단 버튼과 manifest orientation any를 구현했다.
- 제공 WasmFS를 계측해 실제 게임 읽기가 동기 핸들이 아닌 Blob.slice/arrayBuffer 경로임을 확인했다. 시험 묶음 441,422,259바이트·1,248개 ZIP 엔트리는 전부 무압축이었다. path cache는 이미 활성화되어 있었다. 프레임스킵·오디오/video·WASM 메모리는 임의로 바꾸지 않았다.
- 빌드 시 64KiB × 8블록 LRU 캐시를 읽기 함수에 삽입한다. 보관 버퍼는 JS 실행 문맥당 최대 512KiB다. 게임 전체를 메모리에 복사하지 않는다. 원본 public 실행기 JS/WASM과 세이브 쓰기 경로는 변경하지 않았다.
- 메뉴 확인 뒤 새 게임 결정 한 번 → 첫 설명창 검출은 13.880→6.336초였다. 구간 실제 Blob 읽기는 24,226→3,189회, Promise 누적 대기는 7.327→0.566초였다. 초기 Numeric 준비 로그 14.596→10.463초, path cache는 약 8초로 남았다. 관측 간격 약 0.6초다. 근거: local/feedback/phase4/controlled-baseline/, controlled-cached-retry/, performance-summary.json.
- 선읽기로 시작→첫 설명창의 실제 읽은 바이트는 약 81.8→193.7MB로 증가했다. WASM 표시는 전후 589MB다. CPU 프로파일은 남겼지만 Ruby 연산/스레드 대기를 정확히 분리하지 못했다. 아이폰 개선 폭은 미확인이다.
- 형 검사, 7개 파일 32개 단위 시험, 빌드 통과. 증거: local/feedback/phase4/typecheck.txt, unit-tests.txt, build.txt. 캐시 실패 검출은 cache-red.txt.
- CDP 127.0.0.1:9222 HeadlessChrome 158에서 실제 OPFS 게임으로 세로/가로/safe-area 크기·패드 위치, 진단 복사/닫기, 저장 관리 창/계속, 방향+결정 멀티터치, 오프라인 캐시를 확인했다. 최종 UI pageErrors=[]/runnerNotice 빈 문자열. 증거: verification.json, final-runner-log.txt, portrait.png(390×844), landscape.png(844×390), *-safearea.png, diagnostics-landscape.png, pause-landscape.png.
- 초기 프로파일의 CDP 워커 평가 대기, 초기 메뉴/대사 검출 기준 오류는 최종 수치에서 제외했다. 단일 결정 비교의 캐시판 한 번은 화면 준비 90초 시간 초과였다. 당시 진단 미보존으로 원인은 미확정이다(controlled-cached/timeout.txt). 실패 보존을 보완한 재시험은 통과했다. 실제 iPhone/PWA 회전·8BitDo·장시간 안정성·전체 게임/세이브 수명 주기는 재확인 항목이다.
- 독립 읽기 전용 검토의 Critical/Important/Minor 지적은 없었다(review.txt). 게임 자료는 local/에만 있고 git 추적이 없으며 local/과 app/dist 무시를 확인했다. 기존 .claude/는 수정하지 않았다. EXE/DLL 실행·폴더 밖 변경·커밋·푸시·배포는 하지 않았다.
- REPORT-phase4.md를 작성했다. 이 단계에서 멈추며 커밋·배포는 Claude가 검토한다.

## phase5 — 앱 복귀 소리와 휴대용 가상 패드 (2026-12-15)

- `local/feedback/iphone3.txt`를 읽었다. `audio.ts`의 실행기 AudioContext 생성 추적을 확장해 보이는 상태의 visibilitychange/pageshow/focus와 다음 pointerdown/touchstart에서 suspended/interrupted를 재개한다. 거절·미완료 후에도 다음 터치에서 재시도하며 닫힌 컨텍스트를 제외한다. 최초 활성화 뒤 늦게 생성된 컨텍스트도 처리한다.
- `runner.ts`와 `local/runner-src/mkxp-z/src/input/input-retro.cpp`의 실제 대응을 확인했다. 결정/취소·메뉴/대시/스카우터·정보(X)/전환(Y)/이전·다음 페이지(L/R)로 표시하고 Z·시작은 더보기에 넣었다. 기존 video_smooth:false, video_scale_integer:false와 iOS 상단 여백을 보존했다.
- 세로·가로에 하단 왼쪽 큰 방향 영역, 오른쪽 대각선 결정·취소, 위 X/Y·대시, 양 끝 L/R 어깨 버튼을 배치했다. 좌표 기반 8방향·미끄러뜨리기·대각선·멀티터치·눌림 표시와 지원 시 진동 8ms를 구현했다. 물리 패드와 입력 합산을 유지했다.
- 신규 시험 수정 전 8개 실패 확인 후 통과. 독립 검토에서 짧은 방향 탭의 80ms 보장 누락을 발견해 별도 실패 시험으로 재현하고 수정했다. 정상 손가락 해제만 최소80ms, 방향 전환·중립·취소는 즉시 반영한다. 전체 9개 파일 43개 시험·형 검사·빌드 통과. 증거: `local/feedback/phase5/tests-red.txt`, `tests-green.txt`, `short-direction-red.txt`, `review.txt`, `unit-tests.txt`, `typecheck.txt`, `build.txt`.
- HeadlessChrome158의 별도 컨텍스트에서 실제 OPFS 게임을 실행했다. 실제 실행기 AudioContext를 suspend시킨 뒤 복귀 세 이벤트와 패드 터치에서 running으로 복귀했다. interrupted·자동 복구 거절/미완료는 단위 시험 대역으로 검증했다. 실기기 청음 성공으로 주장하지 않는다.
- 390×844·844×390, 세로 위47/아래34와 가로 좌우47/아래21 모의 safe-area, 추가 844×320 가로 배치를 검사했다. 4:3·버튼 겹침/잘림 없음·스크롤 없음을 확인했다. 증거: `portrait.png`, `landscape.png`, `*-safearea.png`, `verification.json`.
- 실제 타이틀 메뉴의 아래→대각선→위→중앙 미끄러뜨리기, 메뉴 커서 변화, 결정 한 번으로 새 게임 첫 설명창 진입, 두 손가락 방향+결정 누름/해제를 확인했다. 증거: `slide-*.png`, `confirm-enters-game.png`, `multitouch.png`, `portrait-game.png`, `landscape-game.png`, `headless.txt`, `runner-log.txt`. 자동 재시험은 타이틀 애니메이션 중 입력한 결과를 성공으로 보지 않도록 메뉴/설명창 검출을 추가했다.
- 실제 iPhone/PWA 앱 전환 후 청음·진동·엄지 도달성과 Bluetooth8BitDo는 미확인이다. 게임 자료와 화면 증거는 local/에만 있고 추적이 없으며 local/·app/dist ignore를 확인했다. 기존 .claude/는 수정하지 않았다. EXE/DLL 실행·폴더 밖 변경·커밋·푸시·배포는 하지 않았다.
- `REPORT-phase5.md`를 작성했다. 이 단계에서 멈추며 후속 커밋·배포는 Claude가 검토한다.

## phase6 — FlipPad 배치와 실물 패드 대응 (2026-12-15)

- iphone4.txt를 읽고 flippad-layout.png를 직접 열어 비율·간격을 확인했다. 세로는 게임 아래 남는 면 전체를 검은 FlipPad처럼 사용한다. 위 L1/L2/R2/R1, 가운데 156px 십자키와 지름60px X/Y/A/B 마름모, 아래 ★/SELECT/START/체크무늬를 배치했다.
- 가로는 요청한 좌우 묶음으로 분리하고 게임/버튼 비겹침을 검사했다. 844×390에서 가상 패드 사용 시 게임460×345, 모의 실물 패드 연결 시520×390으로 확대했다. 연결 해제 시 가상 패드가 돌아온다. 세로 게임390×292.5다. ★는 저장 관리, 체크무늬는 소리 켜기/끄기, 진단은 일시정지 안으로 이동했다.
- 닌텐도식 실물 매핑 A1/B0/X3/Y2, L1=4/R1=5/L2=6/R2=7/SELECT=8/START=9, 방향12~15를 지시대로 연결했다. SELECT는 별도 고속 기능이 없어 RGSS Z, START는 RGSS B다. 물리 버튼별 입력원 분리로 중복 기능 동시 누름의 조기 해제를 방지한다. 기존 슬라이드·대각선·멀티터치·80ms 보장·진동 호출을 유지했다.
- 독립 검토에서 음소거 중 새 running AudioContext 문제를 발견해 수정했다. 실제 게임의 직접 resume 반복 호출이 음소거를 해제하는 문제도 호출 스택으로 확인했다. 새 컨텍스트·늦은 resume·직접 resume를 실패 시험으로 재현하고 생성/재개 경계에서 수정했다. 기존 복귀/터치 소리 복구는 유지했다.
- 전체9개 파일64개 단위 시험·형 검사·빌드 통과. 증거: local/feedback/phase6/unit-tests.txt, typecheck.txt, build.txt, check-exit-codes.txt. 실패 회귀: tests-red.txt, poll-red.txt, mute-race-red.txt, engine-resume-red.txt. 독립 검토: review.txt.
- HeadlessChrome158에서 실제 OPFS 게임을 실행했다. 390×844·844×390, 세로 위47/아래34·가로 좌우47/아래21 모의 safe-area에서 4:3·크기·겹침/잘림/스크롤 없음과 가로 게임/버튼 비겹침을 검사하고 화면을 직접 확인했다. 증거: portrait.png, landscape.png, *-safearea.png, verification.json, qa-summary.json.
- 실제 타이틀 방향 미끄러짐·대각선·커서 이동, A로 옵션 진입/B로 타이틀 복귀, A로 새 게임 설명창 진입, 방향+결정 두 손가락 입력을 확인했다. 증거: slide-*.png, confirm-options.png, cancel-back-title.png, confirm-enters-game.png, multitouch.png, landscape-game.png.
- 실제 실행기 AudioContext의 복귀 세 이벤트/패드 터치 재개, 음소거 뒤 복귀/터치에도 suspended 유지, 다시 켜기 뒤 running을 확인했다. 모의 Gamepad 연결/해제·저장 관리·그 안의 진단도 확인했다. 최종 pageErrors=[], 오류 안내 빈 문자열, 눌린 버튼 없음, 오디오running, 진동 API호출11회. headless.txt에 ERROR가 없고 qa-summary.json은 PASS다.
- 실제 iPhone 청음·진동·엄지 도달성·Bluetooth FlipPad와 필드/전투 전체 조작은 미확인이다. 초기 탐색 실패·음소거 문제는 별도 실패 증거로 보존했다. 게임 자료/화면은 local/에만 두고 추적 없음·ignore를 확인했다. 기존 .claude/와 phase5 계획은 수정하지 않았다. EXE/DLL 실행·폴더 밖 변경·커밋·푸시·배포는 하지 않았다.
- REPORT-phase6.md를 작성했다. 로컬 시험 서버와 별도 헤드리스 컨텍스트를 종료했다. 이 단계에서 멈추며 후속 커밋·배포는 Claude가 검토한다.


## phase7 — 글자 선명도 비교 실험 진행

- tasks/phase7.md에 따라 배포 파일을 수정하지 않고 local/feedback/phase7에서 별도 CDP 컨텍스트로 비교 중이다. 기존 시험 64개, Python 시험 14개, 형 검사 통과(각 시험 로그 및 check-exit-codes.json).
- Noto 가변 원본의 기본 축은 wght=100(Thin)이다. wght=400 정적 Regular와 가변 원본의 별도 번들을 만들었으며, 원본 번들의 SHA-256 동일 및 Fonts/mkxp.json 외 1,246개 항목 CRC·크기 일치를 검사했다(font-evidence.json).
- 390×844 DPR3 모의 실행에서 ResizeObserver.devicePixelContentBoxSize가 390×293을 주는 것을 확인했다. CSS 1280×960 + transform 축소 방식으로 실제 캔버스 1280×960/표시 390×292.5를 확인했다. 실제 iPhone 동작으로 일반화하지 않는다. 최종 비교와 보고서 작성 중.
- 사용자 지시에 따라 기존 F1/F2 확대 조합은 탈락 자료로 보존하고 방향 H(내부 Hires 2/3배)와 P(Galmuri 실제 12/24ppem, solidFonts)를 우선 시험한다. 모든 변형 번들과 실험 코드는 local/feedback/phase7에만 둔다.
- P12의 실제 게임 3장면을 촬영했고 글꼴 프로브 일반/굵게 모두 alphaValues=0,255 및 middlePixels=0을 확인했다. H2는 내부 Bitmap.hires=320×96을 확인했으나 초기 계측 오류와 간헐적 WASM/OPFS 시작 실패가 있어 별도 로그를 보존하며 재시험 중이다. 최종 compare2와 성능 수치·제약을 보고서에 정리한다.

### phase7 최종 — H2/H3 + Noto 우선 비교 완료

- 마지막 「지휘자 추가 (최우선)」에 따라 다른 P 촬영을 중단하고 HN2(Hires2×+Noto Regular400), HN3(Hires3×+Noto Regular400)의 타이틀·대사·옵션·전투 선택 화면을 촬영했다. 원본은 local/feedback/phase7/HN2/, HN3/ 아래 1170×2532 PNG와 verification.json, runner-log.txt다.
- 실제 Bitmap.hires 320×96/480×144, 출력1280×960/1920×1440을 확인했다. 비교판 compare2-title.png, compare2-dialogue.png, compare2-menu.png에 F1S1/H3갈무리/HN2/HN3/기존P12를 같은 좌표로 배치했다. P24는 중단 당시 타이틀만 있어 제외했다.
- 최종 120 Graphics.update 완전 구간에서 HN2 대사30.403FPS·전투15.504FPS, HN3 대사11.975FPS·전투7.620FPS를 기록했다. 두 실행 모두 관찰된 가장 큰 단일 WASM Memory 최대643,301,376바이트(613.5MiB)다. 250ms 용량 추적이며 GPU·프로세스 전체 메모리는 포함하지 않는다. Chrome158/SwiftShader 공유환경의 짧은 표본이므로 실제 iPhone 성능으로 일반화하지 않는다.
- 전투는 phase2-final/saves.zip의 기존Save1 복사본을 게임의 Scene_File.read_save_data로 정상 로드한 뒤 내장 연습이벤트9035를 호출했다. 적27·아군3/4·brightness255와 실제 전투 선택 화면을 확인했다. 일반 플레이 조우나 공격 이펙트 성능 검증으로 주장하지 않는다.
- 타이틀 고정 글자29,920픽셀에서 H3갈무리와 HN3노토의 RGB 차이0을 확인했다(title-glyph-evidence.json). 타이틀은16×24 이미지글자셀을 blt하므로 폰트교체만으로 원본디테일이 늘지 않는다.
- 전투 명령의 /tmp 접근 불가, /Save 삭제 EIO, 오프닝 직후 공통이벤트38의 nil 비교 실패를 각각 보존했다. 최종 실험은 /Save 읽기·메모리1회플래그·기존세이브정상로드로 성공했다. 원본 게임 로직과 배포용 앱 코드는 바꾸지 않았다.
- 최종 비교 산출물 검증 PASS, 오류0(final-verification.json). 초기 F1S1/H3/P12의 측정방식 차이 경고는 보고서에 적었다. 기존 앱64개·Python14개 시험 및 형 검사 통과 로그를 보존했다. 전체ZIP CRC와 보호대상해시 전후 일치, local 추적파일0·ignore를 확인했다(final-scope-audit.json).
- 한국어 REPORT-phase7.md에 추천, 사진 경로, 실제 수치, 실패 이력, 폰트용량/서브셋, 재가져오기 및 배포 후속 변경을 정리했다. 외부 AGENTS.md/tasks/phase7.md/tools/mem-probe.mjs/.claude/docs 변경은 보존했다. 게임 EXE/DLL 실행·커밋·푸시·배포는 하지 않았다. phase7에서 멈춘다.
## lane-layout — 화면 크기와 패드 배치 (2026-12-15)

- `tasks/lane-layout.md`와 기존 phase5/6 구현을 읽고 `lane/layout` worktree에서 진행했다. 시작 커밋은 `27392ca`이며, 기존 단위 시험 64개와 빌드가 통과했다. npm.ps1 실행 정책 때문에 명령은 `npm.cmd`를 사용한다.
- `writing-plans`, `executing-plans`, `test-driven-development` 절차를 적용했다. 계획: `docs/superpowers/plans/2026-12-15-lane-layout.md`. 별도 승인 없이 끝까지 수행하라는 지시를 따라 현재 worktree 안에서만 변경한다.
- 수정 전 실제 게임의 여섯 크기를 촬영했다. 가로 844×390은 460×345, 932×430은 548×411, 667×375는 283×212.25였다. 증거: `local/feedback/lane-layout/before-game/*.png`. 세로는 이미 폭 전체를 사용하고 있었다.
- 실제 앱 DOM·CSS를 사용하는 합성 격자 회귀 시험을 추가했다. 원본/모의 안전 영역, 연결·해제, 회전을 포함한 42상태에서 수정 전 18상태가 실패했다. 375×667의 R2/R1과 X, B와 START 겹침을 재현했다. 증거: `local/feedback/lane-layout/before/results.json`, `layout-red.txt`.
- 고정 384px 가로 예약을 가변 좌우 영역으로 바꾸고, 세로 패드의 크기를 남은 컨테이너 높이·폭으로 계산했다. 세로 높이 예산에 상단44px를 포함했다. 수정 후 첫 42상태 시험은 전부 통과했다. 증거: `local/feedback/lane-layout/after/results.json`, `layout-green.txt`.
- 판단: 667×375처럼 높이 전체 게임과 충분한 크기의 십자키를 양립할 수 없는 경우 글자 가림·겹침0을 우선해 게임 높이를 제한한다. 입력 코드는 보존하고 실물 패드 연결 시 최대 화면과 저장/소리 버튼을 유지한다.
- 별도 Chrome 프로세스 실행은 `spawn EPERM`으로 막혔다. 공용 CDP의 새 컨텍스트와 `DOM.setFileInputFiles`로 제공 게임 번들을 읽어 실제 실행했다. 다른 탭은 조작하지 않았다. 게임 장면 검출의 한 차례 시간 초과는 `scene-detector-timeout.json/.png`에 보존했다.
- 독립 검토가 발견한 375×548의 버튼6쌍 겹침을 추가 회귀 시험에서 재현했다(연결 전/해제 후2상태 실패). 패드 높이248px 이하의 행간을 줄여 최소40px 키를 유지했다. 최종45상태 전부 통과했고, 단위64개·형 검사·최종 빌드도 통과했다. 증거: `short-red/results.json`, `after/results.json`, `layout-green.txt`, `unit-tests.txt`, `typecheck.txt`, `build.txt`, `review.md`.
- 실제 같은 게임 실행에서 기준 커밋 CSS와 최종 CSS의 여섯 크기를 비교하고, 결정 입력으로 설명창을 열어 작은 가로의 글자 가림 없음을 확인했다. 증거: `compare-game/`, `after-game/`. 실물 iPhone/Safari/Bluetooth 검증은 아니다.
- 추가된 시험 음소거 지침을 읽고 이번 레인의 게임 앱에만 음소거를 적용했다. 외부의 `AGENTS.md` 변경과 기존 미추적 작업 지시는 수정·스테이징하지 않는다. 보고서: `REPORT-lane-layout.md`.
- 최종 요약 `qa-summary.json`: 레이아웃45/45, 실제 게임12배치, 게임/버튼 겹침0, pageErrors 빈 배열, 오류 안내 없음. 최종 대사창과 수정 전후 화면을 직접 확인했다.
- 지정7개 파일만 `git add`했으나 공용 Git 메타데이터의 `D:/격신프리저2/rpg-web/.git/worktrees/rpg-web-lane4/index.lock` 생성이 Permission denied로 실패했다. 스테이징·커밋은 미완료이며 우회하지 않았다. 보고서에 후속 커밋 명령을 남겼다. 게임 자료 미추적·ignore·diff 공백 검사를 확인했고 이 단계에서 멈춘다.

## lane-update — 앱 즉시 갱신과 수동 새 판 확인 (2026-12-15)

- `tasks/lane-update.md` 전체와 도중 추가된 「새 판 확인 (새로고침)」 요구를 다시 읽었다. 지정 `lane/update` worktree 안에서 작업한다. 참고 구현 `D:/격신프리저2/web/src/update.ts`와 `main.ts`는 읽기만 했다.
- 수정 전 `npm.cmd test`에서 기존 9개 파일 64개 시험이 통과했다. PowerShell 실행 정책으로 `npm`은 실패해 `npm.cmd`를 사용한다. 계획: `docs/superpowers/plans/2026-12-15-lane-update.md`.
- 원인: 기존 `sw.js`가 HTML까지 캐시 우선으로 반환하고 설치 후 `skipWaiting`하지 않았다. 페이지에는 복귀 시 update 및 갱신된 controller 대응이 없었다.
- 페이지 갱신 모듈을 분리해 시작/복귀 갱신, 새 판 알림, 수동 확인, 최신/서버 실패 안내와 재시작 확인을 추가했다. `starting`과 `running`을 모두 보호해 로딩 중 자동 재시작도 막는다.
- 페이지 동작 8개 실패 시험 후 구현했으며, 새 HTML과 구 워커 설치가 겹칠 때의 반복 재시작 회귀 1개를 추가로 실패 확인 후 수정했다. 페이지 9개 시험·형 검사 통과. 증거: `local/feedback/lane-update/page-red.txt`, `page-install-race-red.txt`, `page-green.txt`.
- 서비스워커/빌드와 브라우저 A/B 회귀는 분담 구현하고 독립 읽기 전용 검토를 진행 중이다. 새 정책과 반대인 phase2 대기 워커 시험 진입점은 새 lane-update 시험으로 연결했다.
- 서비스워커 8개·빌드 3개 신규 단위시험도 실패 후 구현해 통과했다. 설치 완료 후 skipWaiting, 3초 탐색 제한·HTTP 실패/오프라인 대체, 이름 고정 파일 재수신, 구 해시 Worker 승계를 확인했다.
- 독립 검토가 지적한 설치 실패 뒤 버전 방향 오인과 자동 reload 반복을 회귀 시험으로 재현했다. 시작 시 빌드 시각 비교, 세션별 페이지/워커 조합 1회 제한을 추가했다. 페이지 시험은 12개로 늘었으며 전체 12개 파일 87개 시험·형 검사·일반 빌드가 통과했다. 증거: `unit-tests.txt`, `typecheck.txt`, `build.txt`, `page-stale-worker-red.txt`, `page-loop-red.txt`, `review.md`.
- 첫 실제 브라우저 실행에서는 공용 CDP의 페이지 offline 설정이 SW 갱신 요청까지 막지 않는 것을 서버 요청 기록으로 확인했다. 시험 서버 연결도 끊도록 보완 중이며 최초 실패 증거를 보존한다. Chrome 직접 실행은 spawn EPERM으로 실패해 별도 CDP context 및 해당 context의 AudioContext/media 무음 처리를 사용한다.
- 브라우저의 캐시 잔존 관측은 워커가 activating인 시점에 검사했을 가능성이 있어 active.state까지 계측한다. 별도로 구 워커의 지연 fetch/CACHE_APP가 삭제된 캐시를 재생성하는 문제를 단위시험으로 확정했다(`retired-cache-red.txt`). 조회에 caches.open을 쓰지 않도록 고치고 제어권 교체 후 오프라인 준비 상태를 새 워커에서 다시 확인한다. 전체 88개 시험이 통과했다.
- 최종 실제 A/B 브라우저 시험 9/9가 통과했다. 한 번 재열기로 B 화면·제어권, 고정 파일 B 재수신, 구 캐시 제거, 오프라인 B 실행, 복귀/수동 갱신, 시작·실행 중 보호를 확인했다. 6초 지연 탐색은 3,540ms에 캐시로 표시됐다. 증거: `local/feedback/lane-update/results-full.json`과 같은 폴더 스크린숏.
- 실제 번들 441,422,259바이트를 읽기 전용 경로에서 가져와 실행기 시작 완료 뒤 갱신 취소·수락을 검사했다. 추가 전경 시험도 1/1 통과했으나, 화면은 60초까지 검정이어서 타이틀/필드 플레이는 미확인이다. 증거: `results-gameplay.json`, `running-60s.png`. 공용 CDP가 네이티브 확인창을 자동 종료하므로 확인 응답 경계만 시험 대역을 사용했다. 실제 iPhone/Safari 검증은 하지 못했다.
- 수동 적용 취소 뒤 ‘받는 중’ 안내가 남는 회귀를 실패 확인 후 수정했다. 최종 단위88개·형 검사·빌드가 통과했다. 일반 빌드 `28f9c18fd5e76c5c`를 지정 Python 정적 서버(8805)로 열어 현재 판·최신 안내·오프라인 준비·격리·활성 워커와 페이지 오류0개를 확인했다. 증거: `unit-tests.txt`, `typecheck.txt`, `build.txt`, `production-smoke.json`, `production-smoke.png`.
- 한국어 `REPORT-lane-update.md`에 구현, 실패/수정 증거, 첫 도입 전환과 검정 게임 화면·실기기 미검증 한계를 기록했다. 독립 검토의 미해결 Critical/Important는 없다. 게임 자료와 증거는 제외 경로에만 있고 `git diff --check`에서 공백 오류가 없다.
- 지정14개 파일의 `git add`가 공용 Git 메타데이터 `D:/격신프리저2/rpg-web/.git/worktrees/rpg-web-lane5/index.lock` 생성 권한 부족으로 실패했다(종료128). 스테이징·커밋은 미완료이며 우회하지 않았다. `git-add.txt`에 오류, 보고서에 지휘자용 커밋 명령을 남겼다. 시험 컨텍스트와 8805 서버를 종료했고 파일을 보존한다. EXE/DLL 실행·push·배포·다른 폴더 수정 없이 이 단계에서 멈춘다.
## lane-stability — 준비 및 계측 (2026-12-15)

- `tasks/lane-stability.md`를 읽고 기존 `lane/stability` worktree와 8803 포트만 사용한다. 다른 저장소는 읽기 전용이다.
- 초기 앱 단위 64개 및 빌드 통과. 증거: `local/feedback/lane-stability/unit-tests-initial.txt`, `build-initial.txt`.
- 전용 Chrome launch는 `spawn EPERM`으로 실패했다. 공유 CDP의 별도 context + `DOM.setFileInputFiles`로 441MB 번들 가져오기와 오프닝 화면 진행을 확인했다. 증거: `local/feedback/lane-stability/run2/`.
- 제품 코드는 아직 변경하지 않았다. `tools/stability-harness.mjs`와 분석기를 작성 중이며, 실제 워커 렌더링 때문에 메인 스레드 WebGL draws=0이므로 캔버스 화면 해시를 함께 기록한다.
- 최초 오프닝 탐색/준비 시간은 20분 플레이 구간에 포함하지 않는다. run3은 기존 검증 세이브를 시험 시작점으로 복원하고 실제 새 저장/반복 플레이를 수행할 예정이다.
- 직접 브라우저 프로세스 종료/동일 프로필 재시작은 현재 제한으로 미검증이다. 공유 Chrome을 종료하지 않는다.

## lane-stability — 최종 관측 및 인계 (2026-12-15)

- 하네스, 분석기, 24개 분석기 회귀 시험과 실행 안내를 작성했다. 제품 `app/` 코드는 변경하지 않았다. 실제 워커 렌더링 때문에 메인 스레드 draws 대신 캔버스 SHA-256과 PNG를 함께 사용한다. 동일 화면 30초 이상은 `REVIEW`로 남겨 자동 PASS를 막는다. **최종 전체 실행은 `REVIEW`, 단일 soak는 `PASS`**다.
- run8 soak는 11:42:53.225Z–12:07:34.221Z, 실측 1,480.996초다. 초반 포커스 누락 80.265초와 잘못된 중첩 배열 입력 81.478초, 합계 161.743초를 제외했다. 제외 후 벽시계 1,319.253초, 겹친 활성 표본 간격 17개를 통째로 버린 보수적 활성 시간 1,282.322초(21분 22.322초)로 20분 기준을 충족했다. 271 raw cycles 중 252회는 잘못된 배열 무동작으로 성공한 반복에 포함하지 않는다. 근거: `local/feedback/lane-stability/run8/analysis-soak.json`, `analysis-soak-exclusions.json`, `soak.jsonl`, `metrics.jsonl`, `actions.jsonl`.
- soak 안 148표본, 최대 간격 15.566초, OOB·pageerror·수집된 명령 오류·정지 후보 0건이다. WASM 617,480,192바이트(588.875MiB) 고정, JS heap used 첫 49.985/최저 47.953/최고 53.937/끝 50.834MiB다. 후속 reload 표본을 섞지 않았으며 전체 프로세스 RSS나 누수 부재를 입증한 것은 아니다. 요청 1,050건 중 지정 제외 구간 밖은 513건이며 실행 완료 수와 다르다.
- 실제 필드 이동 `final-move-00.png`, 줄거리 `story-entry.png`, 적 2명과 전투 메뉴 `final-move-03.png`를 확인했다. 전투 승리는 미검증이다. 공유 CDP의 별도 context, 모바일 viewport에서 확인한 결과이며 실제 iPhone/PWA·Bluetooth 패드·OS 메모리 압박을 대신하지 않는다.
- 기존 OOB는 시작·640×480 전환 경계의 저장 관리/합성 visibility/오디오 조작과 장시간 시험에서 재현하지 못했다. CDP 종료로 불완전한 시험을 성공으로 세지 않았다. `startup-race/`와 보고서에 보존했다. 합성 `console-regression/`의 OOB 문자열은 감지 시험이며 실제 게임 재현이 아니다.
- 게임 메뉴에서 새 저장한 `Save1.rvdata`는 172,781바이트, SHA-256 `897117c381a60eff427ec81fbcac8ee9f2e47a7532aa2b974946c8d62eb77104`다. soak 종료·reload·재가져오기·최종 단계의 해시가 동일하다. `after-reload-loaded-field.png`와 `after-reimport-retry-field.png`에서 실제 필드를 확인했다. `after-reimport-loaded-field.png`는 검은 화면이므로 성공으로 세지 않는다. 원자료는 `after-soak.json`, `after-reload.json`, `after-reimport.json`, `lifecycle-final.json`과 백업 ZIP 3개에 있다. 독립 검토 `local/feedback/lane-stability/save-lifecycle-review.json`은 JSON 9개/ZIP 3개의 일치와 CRC를 확인한 `PASS_HASH_PRESERVATION`이다.
- 재가져오기 첫 실행은 12:08:41Z reload/import 후 12:08:53Z 시작, WASM 128MiB/AudioContext 0개/검은 화면으로 100초 이상 정체했다. 현재 로그는 OPFS mount와 canvas 크기 출력에서 멈췄으며 OOB는 없었다. `reimport-start-stall.png`와 `reimport-start-stall-log.txt`에 보존했다. 새로고침 재시도에서는 약 589MiB 정상 초기화 뒤 같은 저장으로 필드를 불러왔다. 정체 원인은 미확정이다. 가져오기 정리 순서는 정상으로 읽혔고 열린 핸들 잔존의 직접 근거는 없다. 코어 OPFS Promise/proxy 완료 대기는 조사 후보일 뿐이다.
- 후속 정체가 있는데도 전체 PASS가 되던 분석기 문제를 `lifecycle-stall-red.txt`로 재현하고 수정했다. 최종 `run8/analysis-full.json`은 generation 4의 동일 검은 화면 109.998초/14표본을 `STALL_OUTSIDE_SOAK`로 검출한 전체 `REVIEW`다. 단일 soak는 `PASS`이며, 후속 자료를 포함하기 전의 `analysis-soak.json`은 당시 원본으로 보존했다.
- 하네스의 이전 실행 `Found display driver` 오인식은 접두 행 제외로 수정했다. `stale-ready-regression2/`의 옛 로그만으로는 300ms timeout/종료 코드 1이다. 첫 stale-ready 시험은 PowerShell 인코딩으로 잘못된 fixture라 제외했다. 중첩 배열 무동작 명령은 `invalid-command-regression/`에서 거부/종료 코드 1을 확인했다. 별개로 앱의 시작 Promise/초기 출력만으로 준비 상태가 되어 정체 중 20초 무출력 경고가 누락되는 문제는 미해결 후속 항목이다.
- 앱 9파일 64개 시험, 형 검사, 빌드 종료 코드 0과 분석기 24개 통과 로그를 보존했다(`unit-tests-final.txt`, `typecheck-final.txt`, `build-final.txt`, `check-exit-codes.json`, `analyzer-tests-final.txt`). 공유 Chrome mute flag 조회는 거절돼 미확인이다(`shared-chrome-mute.json`). AudioContext `sinkType: none`과 후속 초기화 `fulfilled`/`running`/`none`은 확인했다(`silent-output-verification.json`, `silent-init-registration.json`). 무음 helper PID 28120을 종료하고, 시험 context 종료 코드 0 및 등록 대상 target 소멸을 확인했다. 포트 8803 서버도 종료했으며 공유 Chrome 프로세스는 유지했다.
- 전용 Chrome 실행 EPERM/ChromeIPC 접근 거부 때문에 실제 프로세스 종료/동일 프로필 재시작은 미검증이다. Game.exe/DLL 실행·npm install·push·배포는 하지 않았다. `git ls-files local`은 비어 있고 `local/`·`app/dist` ignore를 확인했다. 사용자 기존 `AGENTS.md` 변경은 보존했다. `REPORT-lane-stability.md`에 관측 범위의 PASS와 재가져오기 첫 실행 정체를 구분해 기록했다.
- 최종 문서·도구 8개만 `git add`를 시도했으나 공용 Git 경로 `D:/격신프리저2/rpg-web/.git/worktrees/rpg-web-lane3/index.lock` 생성이 `Permission denied`로 실패했다(종료 코드 128). 증거: `local/feedback/lane-stability/git-add-result.txt`. 공용 `.git`은 쓰기 허용 폴더 밖이므로 우회하지 않았고 stage 추가·커밋은 하지 못했다. 기존 `AGENTS.md`는 대상에서 제외했으며 작업 파일을 그대로 남겼다. 이 보고서로 레인 결과를 인계하고 다음 단계는 진행하지 않는다.
## lane-loading — 측정 준비와 후보 조사 (2026-12-15)

- `tasks/lane-loading.md`를 읽고 `lane/loading`의 분리 작업 폴더에서 시작했다. 기준 앱 시험 64개와 빌드가 통과했다. 원본 묶음·세이브는 읽기만 하고 계측용 복제와 로그를 `local/feedback/lane-loading/`에 두었다. 게임 실행 파일·DLL·설치·push·배포는 실행하지 않았다.
- Ruby의 자산 호출·장면 준비·프레임 간격과 WasmFS Blob 읽기를 연결하는 계측기를 만들었다. 묶음 생성기는 `Data/ScriptsWeb.rvdata`에 계측 스크립트만 삽입하고 원래 스크립트의 압축 바이트를 보존한다. 안전 경로·원본 보존 등 Python 시험 9개가 통과했다.
- 직접 Chrome 실행은 `spawn EPERM`으로 거부되어 제공된 CDP의 별도 컨텍스트를 사용했다. 큰 파일 업로드 대신 8802의 전용 로컬 서버에서 OPFS로 스트리밍했다. 따라서 앱의 가져오기 성능 시험은 아니다. 초기 실패와 시간 초과는 각 실행 폴더에 보존하고 비교에서 제외한다.
- 탐색 실행 `baseline-auto1/`에서 타이틀→저장 불러오기→필드, 필드 메뉴, 능력 메뉴, 필드 이동의 종료 상태를 기록했다. 타이틀→필드 20.558초에는 줄거리 대사 입력 시간이 포함되며, 최대 프레임 간격 7.292초를 대형 Blob 읽기 120ms만으로 설명할 수 없었다. 작은 파일·동기 읽기·Ruby 스크립트 호출을 추가 계측하여 원인을 구분 중이다. 아직 제품의 성능 개선으로 주장하지 않는다.
- 실제 OPFS에서 동일 요청을 순차 재생한 `browser-replay.json`에서 16KiB×32 후보는 64KiB×8보다 느려 제외했다(2537ms 대 1249ms; 다른 순서의 기준은 1052ms). 재생은 디코딩·스크립트·화면 지연을 측정하지 않으므로 게임 속도 개선의 근거로 쓰지 않는다. 블록 경계 재사용 후보 `cross-auto1/`은 타이틀 도달 시간 초과로 비교에서 제외했다. 배포 캐시는 아직 변경하지 않았다.
- 추가 계측 `v2-baseline-1/`은 실제 OPFS·Ruby span·무음 경로까지 실행됐다. 저장 복원 3.658초와 명시적 fadeout 60프레임 2.435초·wait 40프레임 1.676초를 구분했다. 타이틀→필드의 수집된 Blob 읽기 416ms 중 360ms/236회가 167,212바이트 Save1 파일이었다. 기존 1MiB 미만 제외가 이 읽기를 캐시하지 않았다.
- 256KiB×2 후보 `v2-256k-1/`은 타이틀→필드 읽기량이 3.32MB→9.08MB로 증가했고 시간도 19.379→22.399초였다. 공유 CPU 변동이 있어 시간 차이를 인과 효과로 단정하지 않는다. 이동 중 무작위 전투도 발생해 그 구간을 동일 필드 이동 비교에서 제외했다. 이후 하네스는 종료 scene을 검사해 `map-encounter`를 따로 기록한다.
- 작은 저장 스냅샷에도 64KiB×8 캐시를 적용하는 후보를 추가했다. 새 시험의 48회→3회 읽기 기대가 먼저 실패한 뒤, 최소 파일 크기 조건 한 줄을 낮추어 통과했다. 최종 채택은 실제 게임 반복 측정 뒤 결정한다. 증거: `small-save-red.txt`, `small-save-green.txt`, `v2-small-save-1/`.
- 독립 검토에서 발견한 fixture 식별 문제는 서버 SHA256·크기와 예상 파일을 대조하도록 수정했다. 수집하지 못한 busy worker를 0건으로 해석하지 않도록 `collection.partial`과 실패 목록을 추가했다. 4워커 중 2개 수집이므로 보고서의 I/O 수치는 수집된 워커에 한정한다. 각 새 context에서 출력만 zero-gain으로 음소거했다. 도구는 자기 context만 조작·종료한다. 일부 실행에서는 공유 탭의 수/URL이 외부에서 달라져 모든 탭이 그대로였다고 단정하지 않는다.
- 작은 세이브 캐시를 채택했다. `v2-small-save-3/`은 네 구간을 완료했고 Save1 실제 읽기 236→10회, 453,092→352,854바이트, 359.860→19.195ms를 확인했다. `v2-small-save-4/`의 앞 세 구간도 같은 읽기 횟수와 11.045ms를 기록했다. 전체 경과 시간은 느려지거나 빨라져 일관된 개선으로 주장하지 않는다. 저장 파일 EOF와 새 스냅샷 분리 시험을 포함한 캐시 시험 8개가 통과했다(`small-save-eof-green.txt`).
- `v2-small-save-1/2`의 타이틀 시간 초과와 `v2-small-save-4`의 목적지 선택 실패를 보존했다. 후자는 120ms 입력이 두 칸 이동한 원인을 확인하고, 측정 시작 전에 30ms 입력과 관측 좌표로 목적지를 보정하도록 수정했다. `firstRequest`로 완료 전 첫 읽기 진입도 구분한다.
- 앞서 프레임 간격이라고 기록한 값은 Ruby `Graphics.update` 완료 간격이다. 네이티브 fade/wait 내부 프레임이 래퍼를 통과하지 않으므로 실제 표시 프레임 정지와 같지 않다. 보고서에 이 한계를 명시했다. 저장 초기화·역직렬화와 명시적 연출 대기가 큰 비중이며, 게임 의미를 바꾸는 초기화 제거는 진행하지 않았다.
- 마지막 `v2-small-save-5/`는 보정된 목적지 `(17,17)` 이동까지 네 구간을 완료했다. Save1 읽기는 다시 10회/352,854바이트/60.645ms였고 타이틀→필드는 25.180초였다. 실제 필드 화면을 확인했다. 능력 메뉴의 post_start 반환 직후 스크린숏은 내용 표시 전 중간 화면일 수 있어 메서드 반환과 화면 완성을 구분했다. 오류/기록 유실은 없었고 자기 context와 CDP 연결을 종료했다.
- 최종 앱 11파일 83시험, Python 안전성 9시험, 형 검사, 빌드가 모두 종료 코드 0으로 통과했다. 증거: `unit-tests-final.txt`, `python-tests-final.txt`, `typecheck-final.txt`, `build-final.txt`. 빌드 실행기 SHA256 `a8d69c6f4cda040d5493407565d1de06d49c38144d7d10678489bfc102045735`가 마지막 실측과 같다. 최종 독립 검토에서 Critical/Important 지적은 없었다.
- `REPORT-lane-loading.md`에 전후 수치표, 반복 편차, 실패 기록, 재현 명령과 iPhone/표시 프레임 미검증 범위를 기록했다. 요청한 로컬 커밋 뒤 이 단계에서 멈추며 push·배포·다음 단계는 진행하지 않는다.
- 커밋 시도는 스테이징에서 막혔다. `git add`가 작업 폴더 밖 `D:/격신프리저2/rpg-web/.git/worktrees/rpg-web-lane2/index.lock` 생성 권한 거부로 종료 코드 1을 반환했다. 허용 범위 밖을 쓰거나 권한을 우회하지 않았다. 따라서 커밋은 미완료이며, 보고서에 명시적 파일 목록과 커밋 명령을 남기고 이 단계에서 멈춘다. 8802 전용 서버는 종료했다. 게임 자료 추적 없음과 `local/`, `app/dist`의 ignore를 확인했다.

## phase8 — 고해상도 글자 적용 진행 (2026-12-15)

- `tasks/phase8.md`에 따라 본 작업 폴더·포트8794에서 H2/Noto 기본 적용을 진행했다. 기준 앱 시험은 14파일107개 통과했다(`local/feedback/phase8/baseline-tests.txt`). 브랜치 생성은 `.git/refs/heads/phase8-hires.lock` 쓰기 거부로 실패했으며 권한을 우회하지 않았다.
- libretro 소스에서 외부 `mkxp.json` 병합과 hires 코어 옵션이 없음을 확인하여 자동 번들 이전을 선택했다. 근거: `local/feedback/phase8/runtime-research.md`. 설정·폰트 이외 항목을 1MiB 조각으로 읽고 CRC를 검사하며 새 파일을 완성한 뒤에만 active를 전환한다. 세이브 디렉터리는 이전 중 열거나 쓰지 않는다.
- 고화질/기본 설정과 이전 회귀시험 7개는 실패 확인 후 통과했다(`profile-red.txt`, `migration-red.txt`, `migration-green.txt`). 쓰기 실패와 게임 본문 CRC 실패 시 기존 active 유지, 이미 적용된 번들 재쓰기 생략, 기본모드1배 전환을 검사했다.
- 앱 boot 자동 이전과 진행률, 새 ZIP·mkxpz 가져오기, ★ 메뉴 `글자: 고화질 / 기본` 다음 실행 안내, 내부1280×960/640×480 고정과 CSS auto를 연결했다. 생성 실행기의 ResizeObserver 패치는 실제 콜백 및 화면 회전 시험으로 검사했다(`canvas-size-green.txt`).
- phase7 Windows Noto 원본에는 실제 게임 표시문자134개가 빠져 있었다. 공식 Noto CJK KR2.004 전체 소스를 정적400/서브셋하고 Noto Sans Math의 ≒1자를 합쳐 누락을 해결했다. 배포파일3,921,800바이트, cmap14,331자·한글11,172자·실제게임2,989자, 누락0. 원본과 추출문자는 `local/feedback/phase8/font/`에만 보관하며 OFL 전문과 출처를 배포 고지에 포함한다.
- 실제 브라우저 검증에서 의도한 폰트503 실패 후 기존 번들·Save1·WebSettings 해시 보존을 확인했다. 최종 화면·성능·기본모드·빌드판 실행기 확인은 진행 중이다. 최종 결과와 제한은 `REPORT-phase8.md`에 기록한다.

- 사용자 추가 결정인 ‘그림자 끄기’를 반영했다. `Web/text_shadow.rb` preload가 기본·개별 shadow setter의 true 요청을 끔 상태에서 차단한다. ★ 끔/켬 선택은 다음 실행부터 적용하며 고화질/기본 공통이다. 프로필v2로 기존 Noto 번들도 정책을 받는다. 게임 스크립트와 세이브는 수정하지 않는다.
- 추가 반영 후 앱130시험·typecheck·build, Python30시험이 통과했다. 증거: `local/feedback/phase8/unit-shadow-final.txt`, `typecheck-shadow-final.txt`, `build-shadow-final.txt`, `shadow/python-tests.log`. Python 실물 번들439,970,901바이트/1,249항목 CRC·보호입력불변 확인(`shadow/build-evidence.json`). 독립 증분 검토 중요결함 없음(`shadow-review.md`).
- 그림자 추가 전 별도 실제SW 시험은 캐시 설치만 확인했다. offline reload에서 격리 준비 시간초과와 CDP 재연결의 에뮬레이션 영향 가능성이 있어 오프라인 자동이전은 미확정으로 남긴다(`offline-final2/추가시험-미확정.md`). 실제 게임 계측 context는SW차단이라 오프라인 성공 근거로 쓰지 않는다.

- 그림자 포함 최종 실측: `browser-shadow-final/`에서 high/off 타이틀 37.003FPS·옵션 32.043FPS·대사 32.877FPS, 내부 1280×960/CSS auto/WASM 613.5MiB를 확인했다. 기본 키 undefined를 high와 직접 비교한 하네스 assertion 실패는 보존하고, 정규화 수정 후 이미 완료한 off 촬영은 반복하지 않았다.
- `browser-shadow-continuation/verification.json`은 종료 코드 0/status complete/errors 0이다. 같은 빌드의 high/on과 basic/off를 실제 재실행했다. 코어 getter probe는 high/off·basic/off에서 enabled/default/forced_true 모두 false, high/on에서 모두 true다. basic/off 실제 타이틀 640×480/WASM 589.0625MiB도 확인했다. 세 프로필의 Save1/WebSettings SHA256이 동일하다. 시험 context 종료와 기존 공유 탭 보존도 확인했다.
- 같은 대사의 끔/켬 비교 `browser-shadow-continuation/text-crops/shadow-comparison.png`를 직접 시각 확인했다. 원본 1170×2532의 동일 좌표를 자른 3배 확대이며 off의 단일 획/on의 겹친 그림자가 구분된다. 원본 경로·좌표·해시는 manifest.json에 있다. 타이틀·대사·옵션의 실제 PNG를 REPORT-phase8.md에 연결했다.
- 최종 빌드 f8464600865fe4a8, 앱 index-NNYLXe7h.js SHA256 6a4aacbf18442f824a2a365eb6d3f34faa4e975ef95f52cc071036514b2b228a. `scope-audit-shadow.json`에서 local 추적 0·배포 게임 자료 0·diff 검사 통과를 확인했다. 원본 Windows 실행 파일/DLL·push·배포는 실행하지 않았고 .git 쓰기 제한으로 변경은 미커밋 상태로 인계한다. 실제 iPhone/오프라인 재실행 미검증 범위를 보고서에 명시했다. phase8과 사용자 추가 요구를 마무리하며 다음 단계는 진행하지 않는다.

## 2026-12-15 — lane/offline

- 자동 이전 전에 저장 공간(현재 번들 크기 + 16MiB)을 확인하도록 추가했다. 조회 실패·용량 부족이면 이전을 보류하고 기존 번들 시작을 허용한다. 자동 이전의 `storage.persist()` 요청 결과도 진단에 남긴다. 용량 guard 제거 시 회귀 3개 실패, 복원 후 10개 통과를 기록했다(`local/feedback/lane-offline/red-unit.log`, `green-unit.log`).
- 페이지 종료로 남은 OPFS 게임/가져오기 임시 파일과 IDB의 count 없는 조각을 다음 쓰기 작업 전에 정리한다. active와 세이브는 제외한다. 정리 전 고아 출력이 남는 실패와 정리 후 복구 결과를 보존했다(`before-cleanup-results.json`, `recovery-final-results.json`). 복구 전용 시험은 OPFS·IDB 2개 통과했다. 재시도 중 실제 backend 용량 초과로 원본을 유지하는 경로도 확인했다.
- 실제 SW의 설치→페이지 종료→서버 연결 차단 + CDP offline→재실행→옛 실물 번들 자동 이전→실제 게임 화면을 독립 context에서 확인했다(`offline-only-results.json`, `offline-reopen-start-canvas.png`). SW 탐색 응답 200·COOP/COEP 헤더·갱신 버튼의 ‘서버에 닿지 않습니다’ 표시를 기록했다. 저용량에서도 옛 Galmuri 번들의 실제 화면을 확인했다(`low-space-old-bundle-canvas.png`).
- 독립 검토의 시험 성공 조건 지적 2건을 반영해 시작 호출/playing 클래스 대신 캔버스 픽셀·글꼴 준비 로그·오류 안내를 검사한다. 중간 동일 context 연속 실행의 검정 화면 실패는 원인 미확정으로 보존했다(`strict-shared-results.json`). 최종 하네스는 시나리오별 context를 사용한다. 실기 iPhone/PWA와 장시간 반복 실행은 검증하지 않았다.
- 최종 앱 단위시험 17파일 134개·타입 검사·빌드가 종료 코드 0이다(`unit-final.log`, `typecheck-final.log`, `build-final.log`). 보고서 `REPORT-lane-offline.md`에 변경, 증거, 중간 실패와 한계를 기록했다. 새 Ruby 패치와 DISPLAY_PROFILE 변경은 없다.
- 최종 브라우저 검증은 분리 재실행을 포함해 5종 모두 통과했다(`verification-summary.json`). 마지막 오프라인 단독 재시험은 종료 코드 0, 자동 이전 완료·실제 게임 프레임 52.8초·오프라인 새 판 안내를 확인했다(`offline-final-results.json`, `browser-offline-final.log`). 단일 전체 명령의 5/5 결과로 표시하지 않는다. 시험 페이지 0개, 추적 게임 자료 0개, 배포 게임 자료 0개, diff 검사 종료 코드 0을 확인했다(`scope-audit.json`). 변경은 미커밋으로 인계하며 이 레인 작업을 종료한다.
## 레인 성능 — 진행 중 (2026-12-15)

- 현재 worktree `lane/perf`에서만 작업한다. 새 `patches/performance.rb`의 Graphics.update 완료 구간을 진단에 표시하고, 연속 20초 18 FPS 미만의 필드/전투에 다음 실행용 기본 화질 예약을 제안한다. 자동으로 화질을 바꾸지 않는다.
- 레인2 미커밋 `data_cache.rb`와 실제 엔진 계약 시험을 검토·복사했다. 브라우저 신규 생성, CLI 생성, 기존 묶음 자동 이전에 두 새 preload를 등록했다. `DISPLAY_PROFILE`은 유지했다. 번들 이전 필요.
- 증거는 `local/feedback/lane-perf/`에 둔다. 초기 시험 묶음의 글꼴 별칭 누락, 자동 입력 누락과 FS 보조 함수 차이에 따른 하네스 실패를 보존하고 보완했다. 기준 실측 `baseline-4`는 타이틀·대사·강제 연습 전투 선택 화면을 완료했다. 공유 GPU 부하가 커 과거 보고서 FPS와 직접 비교하지 않는다.
- 중간 검증은 앱 137개 시험, 형 검사, 빌드, Python 24개 시험 통과. 짧은 장면 전환에서도 저성능 누적을 끊는 추가 회귀시험은 실패→통과를 확인했다(`reset-red.txt`, `reset-green.txt`). 최종 보고서에 최신 전체 검증과 후보 판정을 남긴다.

## 레인 성능 — 완료 및 인계 (2026-12-15)

- 최종 앱 19파일 138시험, typecheck/build, Python 24시험 통과. 게임 자료 없는 실제 mkxp-z 최소 묶음 시험도 통과했다. 제품 Ruby의 Graphics.update 전달·2초 프레임 집계·장면/공백 reset·상세 계측 꺼짐과 실제 UI의 거절·재실행·수락·IndexedDB 저장·현재 해상도 유지까지 검사했다. 증거: `local/feedback/lane-perf/unit-final.txt`, `typecheck-final.txt`, `build-final.txt`, `python-tests.txt`, `runtime-contract/result.json`, `runtime-contract/diagnostics.png`.
- 기준/텍스처1배의 타이틀·대사·강제 연습 전투를 완료했다. 텍스처1배의 수치가 높았지만 글자 해상도가 낮아 미채택. 아틀라스1배는 초기화 대기 시간 초과로 유효 수치가 없고 실행 중 빌드 재생성도 있어 미채택. 고화질 배율 2/2/2 유지. 렌더 FPS 개선을 확인했다고 주장하지 않는다. 전후 수치·연산 비용·실패·범위는 `REPORT-lane-perf.md`와 `summary.json`에 기록했다.
- 로딩 캐시는 네 정확한 경로에 제한해 적용했다. 레인2 원시 수치 여섯 실행을 재집계해 중앙값 1619→1501ms를 대조했고 이 레인에서도 실제 엔진 계약 19개 통과를 확인했다. 이번 레인의 새 전후 측정값으로 혼동하지 않는다. 번들 이전 필요, DISPLAY_PROFILE 유지.
- 읽기 전용 코드 검토 중요 결함 없음(`review.md`). 게임 자료 Git 추적 없음, local/와 app/dist 무시를 확인했다. Git add는 index.lock 쓰기 거부로 실패해 스테이징·커밋하지 않았다(`git-add.txt`). 다음 단계는 진행하지 않는다.
- 8814 시험 서버와 자기 시험 context/CDP 연결을 종료했다(`local/feedback/lane-perf/server-stopped.txt`, 각 완료 결과). 작업 폴더와 미커밋 변경은 검토를 위해 보존한다.


## 2026-12-15 - integrate2

- 통합: screen_layout/image_text 패치와 두 레인의 도구·시험·보고서를 이식. webPatches 등록 통일, noto-h2-v3 및 Python 빌더 일치.
- 검증: 앱 147개, Python 15개, 분석기 6개 통과. 빌드·타입 검사 통과.
- 실행: 옛 번들 자동 이전, Noto 타이틀, 새 게임 대사, Save1 복사본 29개 화면 순회 확인. 아이템 실제 창 경계 초과 0, 세이브 해시 보존.
- 증거: local/feedback/integrate2/{unit.txt,build.txt,python-tests.txt,assertions.json,scope-audit.json,new-game/,screen-audit/}.
- 제한: 보충 정상 조작 불러오기 시험은 CDP 연결 시간 초과. 전체 화면 무결함은 미판정. REPORT-integrate2.md에 상세 기록. 미커밋으로 인계하고 다음 단계는 진행하지 않음.

## 2026-12-16 — QA1 부분 완료 및 인계

- 포트 8822, 현재 worktree에서만 작업. 아래 버튼 안의 손가락 흔들림이 대각선 입력을 추가해 메뉴를 두 번 움직이는 현상을 실제 코어에서 재현(20→22→23)하고 시작 버튼 영역 유지로 수정(20→22).
- 중심·모서리·흔들림·180ms 입력 12회가 각각 한 번 이동하며, 길게 누르기의 첫 반복 23프레임·후속 6프레임을 검사했다. 증거: local/feedback/qa1/before-final, after-final, verification-final.txt.
- 새 patches/message_spacing.rb로 행 시작의 명시된 화자「 형식에 간격 추가. 실제 대사·Ruby 6종 회귀 검사 통과. Noto 구분자 소실과 구분자 없는 특정 원문은 재현하지 못했다. 앱·Python preload 등록, DISPLAY_PROFILE 유지. 번들 이전 필요.
- 첫 글자 잘림은 재현 실패·미해결. 실제 첫 글자 소의 경계/안쪽 Bitmap 표시 픽셀 차이 0개였으나 전체 대화창의 해결 증거가 아니다. 좌표·여백 추측 수정은 하지 않았다.
- 최종 앱 150시험, Python 15시험·20 subtest, build/typecheck 통과. 게임 자료 추적·배포물 0, 원본 번들 해시 보존, 자기 시험 페이지 0 확인. 상세 실패·범위·전후 캡처는 REPORT-qa1.md. QA1 전체 완료로 판정하지 않으며 지휘자 검토용으로 미커밋 인계하고 다음 단계는 진행하지 않는다.

## 2026-12-16 — QA2 완료 및 인계

- 새 patches/kanji_text.rb로 카드 시트의 한자 24칸을 원래 blt 위치에 Noto로 직접 그린다. 주황 아이콘·ZⅡ·다른 시트·부분 영역은 보존한다. Bitmap 교체·native hires 연결은 하지 않는다. 원본 검정색·투명 배경 및 기존 Noto 서브셋의 24자 포함을 확인했다.
- 실제 코어 시험에서 Font 참조 복원 실패와 draw_text 알파 무시를 발견해 수정했다. font.dup으로 복원하고 반투명 blt는 원본 경로로 보존한다. 앱·Python preload 등록, DISPLAY_PROFILE 유지. 번들 이전 필요.
- 무음 공유 Chrome, 포트 8823에서 필드·상태 전후 및 확대 크롭, GC 후 필드 총 5장 확보. 24자 각각 표시·32×32 경계·Font 복원·투명도를 검사하고 dispose/Cache.clear/GC.start/시트 재읽기 24회 통과. 실제 세이브 해시 보존. local/feedback/qa2/assertions.json, result.json, compare-field.png, compare-status.png.
- 앱 20파일 153시험, Python 24시험, typecheck/build, 실제 코어 판정기 통과. 초기 저장 공간 부족에 따른 대용량 자동 이전 보류와 하네스 실패 기록을 보존했다. 최종 게임 화면은 현재 패치가 들어 있는 로컬 시험 번들로 검증했으며 실제 대용량 자동 이전 성공을 주장하지 않는다.
- 자기 시험 context와 서버를 종료했다. 게임 자료 Git 추적·배포물 0, diff 검사 통과. REPORT-qa2.md에 구현·원본 목록·증거·중간 실패·범위를 기록했다. 지휘자 검토용 미커밋 인계, 다음 단계는 진행하지 않는다.

## 2026-12-16 — QA4 진행 중

- `tasks/qa4.md`에 따라 포트 8825의 프로덕션 빌드와 공유 무음 Chrome 독립 context에서 27분 안정성 시험을 진행한다. 원본 번들은 읽기 전용으로 가져오고 실행 증거는 `local/feedback/qa4/`에 기록한다.
- 앱 157시험, build/typecheck, 안정성 분석기 24시험 통과. 실행 번들의 preload 10개(누적 화면 패치 8개 포함) 내용 해시, Noto 고화질 2/2/2, 1280×960 캔버스를 대조했다(`active-bundle.json`, `bundle-checks.json`).
- 필드 이동·실제 전투 공격·메뉴·카드 화면을 캡처했다. 최종 장시간 판정과 저장/불러오기 시험은 진행 중이다. 제품 패치와 DISPLAY_PROFILE은 변경하지 않았다.

## 2026-12-16 — QA4 완료 및 인계

- 현재 누적 패치 전체의 고화질 번들을 실제 게임으로 연속 1,628.616초 실행했다. 활성 관측 1,621.370초, 163표본, 156회 화면 변화이며 오류·정지 후보 0건이다. 기존 분석기의 20분 기준 외에 단일 실측·활성 25분 기준도 통과했다. 증거: `local/feedback/qa4/run2/analysis.json`, `long-run-checks.json`.
- WASM 버퍼는 전체 장시간 구간에서 613.500MiB 유지. JS heap의 구간별 범위와 계측 한계는 `REPORT-qa4.md`에 기록했다. 원인 수정이 필요한 증가 추세·런타임 오류를 관측하지 않아 제품 코드·Ruby 패치·DISPLAY_PROFILE 변경은 없다.
- 실제 전투 최소 3차례, 필드·메뉴·카드·능력치·줄거리·저장을 캡처했다. 고정 입력의 의도와 실제 화면을 구분하고 지도만 펼친 구간을 전투·플레이어 이동으로 세지 않았다. `contact-sheet.png`, `run2/actions.jsonl`, `control.jsonl`에 근거가 있다.
- 실제 저장 2회와 새로고침 불러오기를 수행했다. 백업 ZIP 2개는 각 3파일 경로·크기·해시와 CRC 검사 통과. 두 번째 백업을 새 독립 context로 복원해 필드까지 실제 불러오고 세이브 해시 보존을 확인했다(`save-checks.json`, `backup-checks.json`, `restore-checks.json`, `restore/actual-field.png`).
- 스카우터 표시 상태를 활성화한 별도 실제 코어 복사본에서 생성·표시·종료 6회와 1280×960 캡처·세이브 보존을 확인했다. 일반 플레이 전투·제품 객체 해제 검증과 분리한다. 초기 파일 대조의 불일치는 BOM·개행 차이였고 정규화본 재실행도 통과했다(`scouter/result.json`, `final-evidence-checks.json`).
- 앱 21파일 157시험, Python 24시험, 분석기 24시험, build/typecheck 통과. 원본 해시 보존, 추적·배포 게임 자료 0, diff 검사 통과. 자기 시험 페이지와 8825 서버 종료, 공유 Chrome 유지 확인(`cleanup.json`). 기존 미추적 문서는 보존했다.
- iPhone 실기 메모리 압박과 기존 재가져오기 정체 해결을 주장하지 않는다. 선택 항목인 숫자 간격·전각 라벨은 추가 변경하지 않았다. 한국어 `REPORT-qa4.md`로 미커밋 인계하며 다음 단계는 진행하지 않는다.
# QA5 — 2026-12-16

- `tasks/qa5.md` 수행. 기존 128MiB 첫 실행 정체는 유효한 수정 전 가져오기·재가져오기·자동 이전 각 3회에서 재현하지 못했고 원인은 미확정으로 남겼다.
- 요청된 안전 우회 적용: 새 번들 커밋을 `changed`로 구분하고 가져오기 워커 종료 후 자동 새로고침. 현재 문서의 시작을 차단하며 최신 번들 확인/실패 때는 재시작하지 않는다. Ruby 패치·DISPLAY_PROFILE 변경 없음.
- 수정 후 같은 3개 시나리오 각 3회에서 실제 파일 교체·자동 새로고침 정확히 1회·새 문서 실행을 확인했다. 초기화 정체 0/9, 약 18.543–20.626초에 프레임·화면 확보, 최종 WASM 613.5MiB. 장시간 및 iPhone 실기기 검증은 아니다.
- 최종 유효 18회의 runner·OPFS·워커·잠금·WASM 로그와 캡처는 `local/feedback/qa5/`에 보존했다. `verification.json`/`verification-full.txt`의 18회 검사와 `contact-sheet.png` 직접 판독 통과. 할당량 부족으로 교체되지 않은 예비 회차와 하네스 초기 오류는 최종 통계에서 제외하고 보고서에 명시했다.
- 새 자동 시험 8개 포함 앱 23파일 165시험, typecheck, 최종 수정본 build 통과. 읽기 전용 코드 검토의 화면 판정 지적을 PNG 검증에 반영했다. 증거: `unit-final.txt`, `typecheck-final.txt`, `build-final.txt`, `unit-red.txt`, `worker-red.txt`.
- 원본 번들 해시 일치, 추적된 local 자료 0개, ignore·diff 확인. 시험 context/8826 서버 종료, 공유 무음 Chrome 유지. 커밋은 지휘자에게 맡기고 한국어 `REPORT-qa5.md`로 인계한다. 다음 단계는 진행하지 않는다.

## 2026-12-16 — QA6 완료 및 인계

- `tasks/qa6.md`에 따라 앱 복귀 오디오 경로를 점검했다. 키보드 capture·패드 눌림·suspended/interrupted statechange 복구, pagehide/pageshow 억제·재개, 재개 실패/미완료 안내 「소리 켜기 — 탭」을 추가했다. 사용자 음소거를 유지한다.
- 실제 게임 시험에서 실행기가 직접 호출한 resume의 거절 미처리 오류를 재현하고, 원래 Promise 결과를 보존하는 거절 처리기를 추가했다. 수정 전 신규 3실패 및 직접 resume 미처리 오류 기록: `local/feedback/qa6/tests-red.txt`, `direct-resume-red.txt`.
- 앱 23파일 169시험·typecheck·build 통과. 무음 공유 Chrome 독립 context/8827에서 실제 게임 컨텍스트와 추가 실제 컨텍스트의 복귀·입력·안내·음소거 총 13항목 통과, 페이지 오류 0건. 실행기 자동 resume을 억제한 최종 재시험에서도 각 복구 후 currentTime 최소 0.24초 증가. `browser-result.json`, `summary.json`, `events.json`.
- 세로·가로 안내 및 복구 화면을 직접 확인했다: `hint-portrait.png`, `hint-landscape.png`, `recovered.png`. 초기 합성 포인터/거절 시험 실패는 별도 보존했다. iOS 네이티브 interrupted·전화/Siri·실제 앱 전환·청음·Bluetooth 패드는 미확인이다.
- AudioWorklet/EmAudio 출력 경로와 읽기 전용 SDL/OpenAL 전경 복귀 코드를 점검했다. 별도 WASM 장치 함수를 호출하지 않는다. Ruby 패치·DISPLAY_PROFILE 변경 및 번들 이전 필요 없음. 추적 local 자료 0, ignore·diff 확인. 자기 시험 context/8827 서버 종료, 공유 Chrome 유지. 한국어 `REPORT-qa6.md`로 미커밋 인계하고 다음 단계는 진행하지 않는다.

## 2026-12-16 — QA7 구현 및 검증 진행

- 사용자 번들에서만 카드 시트를 읽어, 유파 원본 도트의 Scale2x와 코드로 그린 별·한자숫자 볼·아라비아 숫자를 한 장의 PNG로 생성한다. 얼굴·프레임은 원본 최근접 확대를 유지한다. 새 가져오기와 기존 번들 이전에 같은 생성기를 연결하고 `card_art.rb`를 마지막 preload로 등록했다. DISPLAY_PROFILE은 유지한다. 번들 이전 필요.
- 실제 코어의 전투·카드·상태 전후 1280×960 화면과 생성 PNG를 확보했다(`local/feedback/qa7/`). 최초 시험의 저장 할당량 부족과 준비 코드 함수명 문제를 수정한 하네스로 재시험 중이다. 초기 회차 로그는 `initial-run/`에 보존했다.
- 앱 자동 시험 175개, typecheck/build 통과. 원본 스크립트의 스킨 1~8 좌표 대조와 읽기 전용 코드 검토에서 중요 결함을 발견하지 않았다. 현재 610초 카드 갱신·캐시/GC·전투 장면 재생성 시험의 최종 결과를 기다린다.

## 2026-12-16 — QA7 완료 및 인계

- 실제 최종 코어 시험에서 610.111초, 카드 재출력 153회, 전투 장면 재생성 5회를 수행했다. OOB·Ruby 예외·페이지 오류 0건, 전투 중 WASM 버퍼 표시는 기존·새 판 모두 614MB다. 2초 프레임 중앙값은 16.469→15.814 FPS(약 -4%)이며 공유 소프트웨어 렌더러와 서로 다른 시험 길이의 한계를 보고서에 적었다.
- 1280×960 캡처 10장, 전투·카드 목록·상태의 전체/확대 3단 비교, 실제 64조합 화면을 확보했다. 스킨 1~8의 값·좌표 64행, 별 1~7/Z 연결 성분, 대상 밖 시트 픽셀·얼굴 도트 불변, 세이브 해시 보존 자동 검증 통과. `local/feedback/qa7/verification.json`, `result.json`, `compare-*.png`.
- 앱 24파일 175시험·typecheck·build 통과. 준비 하네스의 할당량·화면 전환·랜덤 조우 제한으로 실패/중단한 예비 회차를 별도 보존하고 최종 통계에서 제외했다. 제품 패치 오류와 구분해 `REPORT-qa7.md`에 기록했다.
- DISPLAY_PROFILE 변경 없음. **번들 이전 필요**. 게임 자료는 local에만 보관하고 커밋·push·배포는 하지 않았다. 미커밋 상태로 지휘자에게 인계하며 다음 단계는 진행하지 않는다.

## 2026-12-16 — QA7 지휘자 검토 수정

- `zoom-one.png`의 원본 주황 볼·검은 외곽선 잔여를 확인하고, 생성 시 앞면 프레임 8개의 볼 부분만 반대 모서리의 원래 바탕·장식선으로 복원했다. 숫자를 보라 바탕 위로 이동하고 hires 바깥 두께 1.8px의 진한 외곽선을 추가했다. 가운데 한자 영역은 검토 전과 픽셀 단위 동일하다.
- 새 회귀 판정은 수정 전 주황 잔여 2,912픽셀로 실패했다. 수정 후 생성 프레임·볼 주변 링 714점·실제 카드 목록 캔버스의 링 주황 잔여 모두 0. 실제 첫 카드와 생성 조합 RGB 오차 0, 16개 숫자 타일의 진한 외곽선 존재를 검사했다. `local/feedback/qa7/revision-verification.json`, `zoom-one.png`.
- 앱 24파일 176시험·typecheck·build 통과. 최신 그림은 40초 실제 코어 재시험이며 검토 전 610초 결과는 `pre-review/`에 구분해 보존했다. 비교·확대 캡처와 REPORT-qa7.md 갱신. `REVISION = 2`로 기존 번들 그림 재생성을 유발하며 DISPLAY_PROFILE 변경 없음. 번들 이전 필요, 커밋 금지 준수.

## 2026-12-16 — QA7 원판 Z·주황 방어 볼 피드백

- 직전 중단된 선택안 비교 요청은 최신 지시로 대체했다. 원본 위·아래 Z가 같은 검정·보라 도트임을 확인하고, 테두리 없는 `(232,40,16,16)`에서 분리해 Scale2x 및 정수 최근접으로 볼 안 28×28·옆 라벨 13×13에 적용했다. 색 보간·폰트 Z 대체 없음.
- 아래 볼은 위와 같은 노랑→주황 그라데이션, 구별되는 갈색 테두리, 검정 一~七로 바꿨다. 옆 1~7 라벨은 밝은 금색과 기존 진한 외곽선을 유지한다. 위 볼·별·숫자 1~7과 가운데 한자는 직전 판과 픽셀 단위 동일하다.
- 신규 검사 수정 전 실패를 확인한 뒤 통과. 볼 안 Z 각 616픽셀 원판 처리 결과와 일치, 라벨 각 133픽셀은 검정·보라만 사용한다. 아래 8값 주황색·一~七 검정 잉크, 생성/실제 화면 링 주황 잔여 0, 64조합·대상 밖 픽셀·얼굴·세이브 해시 보존 검사 통과. `local/feedback/qa7/z-verification.json`, `revision-verification.json`, `verification.json`.
- 최신 40.048초 실제 코어 시험에서 예외·페이지 오류·OOB 0, WASM 표시 614MB. 앱 24파일 177시험·typecheck·build 통과. `compare-*.png`, `compare-z-orange.png`, 원판 Z가 위·아래에 있는 카드를 나란히 자른 `zoom-one.png`, REPORT-qa7.md 갱신. 직전 증거는 `pre-z-orange/`에 보존했다.
- `REVISION = 3`으로 번들 그림 재생성이 필요하며 DISPLAY_PROFILE은 유지했다. 자기 8828 시험 서버·context만 종료하고 공유 Chrome은 유지한다. 이번 변경은 커밋·push·배포하지 않고 인계한다.

## 2026-12-16 — QA8 완료 및 인계

- 전투 「도망」의 메뉴 시트/96×86 contents/y=-3 복사 경로를 실제 코어 로그와 확대 PNG로 확인했다. 새 text_bounds.rb에서 16px 문자표·재착색 크기, 32px 메뉴 행, 작은 싸우다 표시의 전체 행 축소를 보정했다. 실제 창 계측에서 추가로 발견한 필드 위 경계, 상태 라벨 복사 범위, 다열 명령 배치, 합성 문자열의 오른쪽 넘침도 원인 단위로 보정했다. 카드 아트 파일은 수정하지 않았다.
- 8개 이미지 시트 1,039셀·메뉴 28영역 등을 포함한 1,507항목의 실제 코어 래스터 검사에서 보정 전 80항목 실패 → 보정 후 0항목 통과. 원문 창 리터럴 191개·Vocab 15종과 첫 글자 표본을 포함했다. 실제 창 검사도 이전 8건 실패 → 최종 162건/0건이며 상세 로그 표는 진단 버퍼 누락으로 161행임을 보고서에 명시했다. 실제 Cache 괄호 2칸, 재착색 8글자의 독립 18px 알파 비교 불일치 0, 세이브 해시 보존 확인.
- 증거: local/feedback/qa8/surface-table.csv, live-verification.json, comparison.json, compare-battle.png, compare-atlas.png 및 필드/상태/카드/상점/세이브/메시지 비교 PNG. 초기 인코딩 실패·메뉴 전체 이동 실패·실제 창 추가 실패는 최종 결과와 구분했다.
- 앱 25파일 182시험·typecheck·build 통과. 실제 필수 8장면 완료, 페이지 오류·Ruby 예외·OOB 없음. 검사 범위는 정의된 문자표와 현재 장면 상태이며 모든 게임 분기 플레이를 뜻하지 않는다. 별도 코드 검토 지적을 반영하고 한국어 REPORT-qa8.md 작성.
- DISPLAY_PROFILE 유지, **번들 이전 필요**. 게임 자산 추적 0/ignore 확인. 커밋·push·배포 없이 인계하고 QA8에서 멈춘다.

## 2026-12-16 — QA8 최종 검토: 글꼴 축소 철회

- 위 QA8 기록의 22→18·36→32 축소 방식은 최종 지시에 따라 철회했다. 문자표는 원래 22px·원래 위치, 메뉴 32px 행은 원래 36px를 유지한다. 셀 사방 4px 투명 여백의 별도 아틀라스와 확장 blt로 셀 밖 잉크를 보존한다. 조합 문자열·change_tone도 같은 경로를 사용한다. 메뉴 마지막 행은 실제 잉크를 측정해 contents 경계 안으로 y만 최소 이동한다.
- 작은 싸우다 전체 행 표시, 상태 라벨 120px/y=92, 필드 메뉴 -3, 상점 가로 배치, 합성 문자열 오른쪽 맞춤은 유지했다. card-art.ts·card_art.rb는 수정하지 않았다.
- 최종 전체 경계 1,507항목: 이전 80 실패 → 이후 0. 원래 비잘림 961셀은 이전 렌더와 픽셀 변경 0. 실제 Cache→조합→확장 복사 1,039셀은 독립적인 원래 22px 렌더와 RGBA 불일치 0. 실제 글꼴 5,264호출에서 원래 크기 위반 0. 실제 창 187건 단언 중 잘림 0(진단 버퍼 상세 직렬화는 185행). 괄호 2열·재착색 8글자 검사와 세이브 해시 보존도 통과했다.
- 증거: local/feedback/qa8/after-audit.json, preservation.json, live-verification.json, live-result.json, live-console.txt. 철회한 축소 방식의 보존 검사 실패 960셀은 pre-overflow/preservation.json에 남겼다. 최종 compare-status/shop/battle/field.png 및 text-size-check.png를 재생성했다.
- npm test 25파일 182시험, typecheck, build 모두 종료 코드 0. REPORT-qa8.md를 최종 방식과 범위·진단 버퍼 한계에 맞춰 다시 썼다. DISPLAY_PROFILE 유지, 번들 이전 필요. 커밋·push·배포 없이 QA8에서 멈춘다.

## 2026-12-16 — QA9 글자 복사 경계·상태 유파 배지

- 실제 native draw_text/blt/stretch_blt 계보와 Sprite/Window의 src_rect·viewport·화면 경계를 계측했다. 부분 셀/viewport/반복 복사 회귀는 수정 전 4개 실패→수정 후 통과, 이웃 셀 배제와 두 칸 헤더 픽셀 보존을 더해 최종 코어 시험 6개 통과. 셀 선택은 16px 원본 셀과 24px 확장 셀 기준으로 구분했다.
- 필드의 맵·세이브·작전·옵션과 전투 도망의 잉크가 87px를 요구하지만 contents는 86px인 원인을 확인했다. Hires 잉크 경계 판독 및 해당 창 높이 118→119로 수정했다. glyph 22px/menu 36px와 행 간격은 유지한다. 축소 복사 필살기 대조군은 하단 231 Hires 픽셀 손실을 검출한다.
- 상태의 괄호+한자만 HD 배지로 교체했다. Noto Serif JP Bold로 24종 생성, 실제 상태 절대 위치와 25회 복사 사각형 단언 통과. 최초 캔버스 확대안의 기존 카드 432픽셀 변경을 발견해 기존 크기 렌더→RGBA 복사 방식으로 수정했다. 기존 시트 3200×928 전체 변경 0, 상태 배지 밖 변경 0. 실제 카드 목록도 점멸 커서 736픽셀 이외 변경 0.
- 최종 `final-v3`: 실제 코어 29개 캡처, 고유 계측 5,634행 모두 수집(대조군 983행/화면 4,651행). 검사한 최종 표시 잘림 0, 확장 표면으로 보존되는 legacy 준비 표면 손실 16건과 의도적 검출 대조군 4건은 별도 기록했다. 글꼴 2,920호출 크기 위반 0, Ruby/페이지 오류 0, 세이브·설정 해시 보존. 공유 Chrome 무음 인자 확인 및 시험 context 종료 확인.
- 증거: `local/feedback/qa9/verification.json`, `final-v3-copies.csv`, `final-v3-losses.json`, `final-v3-result.json`, `pixel-preservation.json`, `compare-status-badge.png`, `badges-24.png`와 화면별 PNG. 그림 속 글자 전체, 모든 캐릭터/대사/전투 연출/합성 결과/엔딩 전체를 플레이한 검사는 아니며 미검사 경로는 REPORT-qa9.md에 명시했다.
- npm test 26파일 188시험, typecheck, build 종료 코드 0. 독립 읽기 검토 지적을 반영했다. 새 제품 패치 2개를 preload에 등록했고 card_art REVISION=8, DISPLAY_PROFILE 유지. **번들 이전 필요**. 게임 자료는 local에만 보관하며 커밋·push·배포 없이 QA9에서 멈춘다.

## 2026-12-17 — QA10 기술 연출 숫자 배경

- 실제 오토 전투에서 아군·적 양쪽 숫자 상자를 재현했다. 숫자 재조판의 clear_rect가 상태칸 바탕 `(255,216,160,255)`를 알파 0으로 지우는 원인을 실제 코어 12건으로 확인했다.
- 새 battle_number_background.rb에서 연출 output_status 동안 숫자 조판의 지우기만 기존 바탕색으로 처리한다. 글꼴 크기·위치는 유지하며 예외에도 범위를 복원한다. 공통 preload 등록, DISPLAY_PROFILE 유지, **번들 이전 필요**.
- 최종 before-final/after-final 각각 7장 완료, 예외·페이지 오류 없음, 세이브·설정 해시 보존. 코어 회귀 시험 3개 통과, 대조군 숫자 배경 시험 실패를 확인했다. 상태·카드·상점·전투 상단 전체 픽셀 변경 0. 증거: local/feedback/qa10/comparison.json, 각 실행 result.json·console-live.txt·PNG와 확대 비교.
- 앱 26파일 190시험, tsc, build 통과. 초기 시험 계측 alias 재귀 오류는 계측 prepend/super로 수정해 최종 실행에서 해소했다. QA7 probe 원복 및 qa7-prepare 재실행 완료. 한국어 REPORT-qa10.md 작성, push·배포 없이 QA10에서 멈춘다.
- 커밋 준비의 git add가 외부 공통 Git 메타데이터 index.lock 쓰기 권한 거부로 실패했다. 커밋은 생성하지 못했으며 지휘자 커밋 필요. 상세 오류는 REPORT-qa10.md에 기록했다. 게임 자료 추적 0 및 local ignore 확인.

## 2026-12-17 — QA12 전투 메시지·줄거리 확대

- 새 message_layout.rb를 preload 마지막에 등록했다. 전투 메시지는 마커가 붙은 contents에서만 문자열 단위로 Noto 32 조판, 일반 폭 공백, 넘치는 줄만 축소한다. 창 하단478px, 32px 행 간격을 확보했다. 줄거리는 원래 별도 Window_Message 경로였으며 줄 단위 조판·3행 페이지, 짧은 창2행 페이지를 적용했다.
- 실제 무음 Chrome/mkxp-z 코어 전후 캡처 완료. 최종 이후10장, 코어 시험12개, 오류0, 세이브·설정 해시 보존. 전투 알파 잉크 높이28→41px(1.46배), 캡처 검은 잉크 기준 메시지1.52배·줄거리1.64배. 상태·카드·실제 연출 및 한글 순간이동 스킬 출력의 전체 화면 픽셀 차이 모두0.
- 증거: local/feedback/qa12/{before,after}/result.json·console.txt·PNG, comparison.json, compare-*.png, npm-test.txt·typecheck.txt·build.txt. 재현 도구 qa12-prepare.py/probe.rb/selftest.rb/harness.mjs/compare.py 추가. 초기 계측 전역 상태·인코딩 오류를 수정한 뒤 최종 실행을 새 context로 완료했다.
- 앱27파일193시험, tsc, build 통과. REPORT-qa12.md 한국어 작성. DISPLAY_PROFILE 유지, **번들 이전 필요**. 아이폰 실기기 시험은 하지 않았다. 게임 자료 추적0/local ignore 확인. push·배포 없이 QA12에서 멈춘다.
- git add 및 git commit 실제 시도는 공통 메타데이터 index.lock 권한 거부로 모두128 실패했다. 커밋 미생성, 지휘자 커밋 필요. 증거: local/feedback/qa12/git-add.txt, git-commit.txt.

## 2026-12-17 — QA13 전투 선택 창 조판

- 실제 코어에서 피콜로 기술 목록의 커서 0·3·4 상태를 재현했다. 선택 여부와 기술명 픽셀은 무관했다. 원래 확장 blt에서 다음 행을 복사하면 폭렬마광포의 잉크 경계가 Hires y=253→247로 잘리는 것을 출력 단계별로 확인했다. 숫자·커서 출력은 경계를 바꾸지 않았다.
- 새 battle_selection_layout.rb로 전투 기술 목록·설명, 작전 본문, 전투에서 여는 카드·아이템 이름·설명을 문자열 단위/기본 크기32로 조판한다. 넘치는 문구만 비례 축소하고 소모 KI·아이템 수량 정렬과 일반 카드 목록을 보존한다.
- 앱28파일196시험, tsc, build 종료 코드0. 실제 코어 QA13 11시험·QA12 12시험 통과. 전후 각15장 캡처, 보존 대상17개·선택 상태6개 비교 모두 픽셀 차이0. 최종 페이지 오류·Ruby 예외·OOB 없음, 시험 세이브·설정 해시 보존.
- 증거: local/feedback/qa13/{before,after}/result.json·console.txt·diagnostic.txt, comparison.json, compare-*.png, npm-test.txt, typecheck.txt, build.txt. REPORT-qa13.md 한국어 작성. 아이폰 실기기 미시험. DISPLAY_PROFILE 유지, **번들 이전 필요**. 게임 자산 추적0/local ignore 확인. push·배포 없이 QA13에서 멈춘다.
- git add·commit 실제 시도는 공통 Git 메타데이터 index.lock 권한 거부로 각각128 실패했다. 커밋 미생성, 지휘자 커밋 필요. 증거: local/feedback/qa13/git-add.txt, git-commit.txt.

## 2026-12-17 — QA14 타이틀로 돌아가기

- ★ 일시정지 메뉴에 확인창을 거치는 타이틀 복귀를 추가했다. 패드 매핑과 분리된 PhysFS 파일 신호를 WasmFS 위치 0에 기록한다. 복원 중 차단, 취소 시 정지 유지, 페이지 새로고침 없음.
- native Reset은 원본 resize_screen alias 재평가 재귀로 실패했다. 내부 __reset__ API도 샌드박스 미노출이어서, 새 title_return.rb의 Request 예외로 내부 루프를 Main까지 중단하고 공개 오디오 정지·렌더 객체 dispose·전역 초기화 후 Main만 재시작한다. Graphics.wait 분할과 OP 플래그 해제 포함. preload 등록, DISPLAY_PROFILE 유지, **번들 이전 필요**.
- 실제 무음 Chrome/mkxp-z에서 필드·전투·연출·상태·대사 대기·긴 Graphics.wait·실제 input_loop_run·OP 맵의 복귀→타이틀→실제 이어하기 로드→카드 선택을 확인했다. 추가 실제 마광포 처리 중 복귀도 통과했다. 게임 캡처31장/코어 단언31개, 새 게임2회, 세이브·설정 SHA-256 보존, 페이지 이동0, 최종 Ruby 예외·페이지 예외·WASM OOB 없음.
- 증거: local/feedback/qa14/{after,skill}/result.json·console-live.txt·PNG, verification.json, contact-sheet.jpg. 신호 재요청 시 writeFile이 [0,1]로 추가되던 현상을 위치0 write로 수정하고 반복 복귀를 검증했다. 독립 검토의 OP 플래그 지적 반영. 장면 구성은 로컬 계측이며 초기 전투 이벤트38/205를 생략했다. 아이폰/실물8BitDo 및 전체 이벤트·필살기는 미시험.
- 앱30파일205시험, npx tsc --noEmit -p ., build 모두 종료코드0. REPORT-qa14.md 한국어 작성. 게임 자산 추적0/local ignore 확인, push·배포 없이 QA14에서 멈춘다.
- git add 실제 시도는 공통 Git 메타데이터 index.lock 권한 거부로128 실패했다. commit --only도 신규 파일이 미등록 상태라 pathspec 오류로1 실패했다. 커밋 미생성, 지휘자 커밋 필요. 증거: local/feedback/qa14/git-add.txt·git-commit.txt·git-exits.txt.

## 아이폰 앱용 합본 (v1.1.4)

- `python tools/build_native_zip.py --version 1.1.N` → `local/native/DBZ-RPG-KR.zip`(약 414MB). 원본 ZIP과 한글판을 합치고 `patches/native_boot.rb`를 맨 앞 스크립트로 넣는다. 만든 뒤 전체를 다시 읽어 대조한다.
- 시험: `python tools/test_native_zip.py`, `python tools/native_asset_audit.py`, `node tools/native-harness.mjs <이름> <단계.json> [--probe 파일.rb]`.
- 확인함(PC의 mkxp-z WASM 코어, 루비 3.3.10): 패치 17개 적용, 이어하기, 필드, 전투, 공격 연출, 상태창, 저장 후 재독, 새 게임, 여덟 상황 중 여섯(전투·연출·상태창·대사·버튼 대기·오프닝)에서 F7 타이틀 복귀 뒤 이어하기.
- 원본에도 없는 그림 10개를 부르는 곳은 `patches/native_asset_guard.rb`가 비슷한 그림이나 빈 그림으로 대신한다.
- 실기기(사용자 사진, 2026-12-20): 이전 판(native-5)이 앱에서 필드까지 돌아가지만 화면 보정이 꺼지고 카드가 세로로 밀렸다.
  - 원인 1: 앱 엔진(mkxp-z-apple-mobile v39, `filesystem-binding.cpp`의 `_marshalLoad`)은 루비 2.7 이상에서 `Marshal.load`의 콜백 인자를 버린다. 첫 패치 `encoding`의 자체 검사가 실패하고 뒤 패치가 모두 건너뛰어졌다. `_mkxp_load_alias`를 쓰도록 고쳤다.
  - 원인 2: 앱 엔진은 `Hires/` 그림을 원본과의 크기 비율로 겹친다. 시트 아래에 배지 68줄이 더 있어 세로 비율이 2가 아니었다. 시트를 정확히 두 배로 만들고 배지는 `web_status_badge.png`로 나눴다.
  - PC 재현: `node tools/native-harness.mjs <이름> <단계> --before tools/app-engine-marshal.rb`. 수정 전 1/17, 수정 후 17/17 적용.
- `Data/Scripts.rvdata`를 묶음 밖에도 똑같이 둔다. Empo 0.12.0 이하는 묶음 안의 스크립트를 보지 못해 루비 1.8을 고르기 때문이다.
- 웹판 실행 확인: `node tools/web-smoke.mjs <이름>`. 빌드한 `app/dist`를 독립 Chrome에서 이전 번들로 시작해 이어하기까지 찍는다.
- 타이틀 왼쪽 위에 버전을 표시한다. 보정이 빠지면 `화면 보정 1/17 이유`가 붙는다. 같은 내용이 게임 폴더의 `patch-log.txt`에도 남는다.
- 카드 볼 옆 숫자를 키우고 옆 Z를 숫자와 같은 금색·외곽선으로 맞췄다(웹판 공통). v1.1.4에서 볼을 바깥 테두리 안으로 넣고 숫자를 볼·주황 선과 떼었으며 숫자·Z를 원래 비율로 되돌렸다(`cardFaceLayout`, 선 위치는 게임 화면에서 잰 값).
- PC 시험에서 시작 직후 `memory access out of bounds`가 간헐적으로 찍힌다(2026-12-20, 같은 조건 6회 중 4회). 웹용 WASM 엔진의 `checkMailbox` 안이며, 2026-12-15 phase7 기록과 함수 번호·주소가 모두 같다. 카드·합본 변경과 무관하고 게임은 계속 진행됐다. 앱은 WASM을 쓰지 않는다.
- 미확인: 고친 판(v1.1.4)의 실제 아이폰 앱 화면.

## 글자 크기 통일 (앱 v1.2.0)

- 새 `patches/uniform_text.rb`: 목록·상태·전투·옵션 등 모든 문장을 Noto Sans KR 32로 그린다. 한 줄의 글자를 모았다가 화면 갱신 직전에 그려 옆 글자와 겹치지 않게 한다. 자리가 모자라면 가로만 70%까지 좁히고, 더 좁으면 크기를 줄인다.
- 이전 `draw_text` 기본 크기는 20, 칸 글자는 22였다.
- `無限`은 `무한`으로 쓰고 오른쪽 끝을 창 안에 맞춘다. 메뉴 제목 그림(`필살기` 등)과 `名前` 그림의 동료 이름도 글자로 바꿔 그린다.
- 숫자 줄이 붙지 않게 전투 상태창 줄 간격을 16→18px로 벌리고 창을 14px 늘렸다. 상태 화면 위 창은 4px 늘리고 아래 창은 4px 줄였다.
- 예외: 보라색 상자 안 번호 28, 스태프 자막·타이틀 버전 표시·카드 그림 안 숫자는 그대로다. 합성 레시피의 긴 줄은 가로 71~77%로 좁혀진다.
- 확인함(PC 코어): `steps-screens.json`으로 34개 화면을 찍어 잘린 글자가 없는 것을 눈으로 봤다. 하네스에 준비된 화면마다 찍고 넘어가는 `sweep` 단계를 추가했다.
- 미확인: 실제 아이폰 앱 화면.

## 데미지 표시 기본값을 위로 (앱 v1.2.1)

- 새 `patches/option_defaults.rb`: `데미지 표시`(변수 29)를 새 게임에서 `위`로 시작한다. 예전 세이브의 `아래`는 처음 불러올 때 한 번만 `위`로 옮기고, 세이브에 남는 표식으로 다시 바꾸지 않는다. 직접 고른 `아래`·`양쪽`은 유지된다.
- 확인함(PC 코어, 앱 엔진 조건): 예전 세이브 이어하기 뒤 값 1, 새 게임 1, 직접 고른 0은 저장·재독 뒤 0. 실제 공격 두 번에서 피해량이 위에만 표시됐다.
- 자동 저장(`Save_Auto.rvdata`) 확인함: 실제로 저장하고 `DDS::Auto_Save.load`로 불러왔다. 표식 없는 `아래`→`위`, 표식 없는 `양쪽`→그대로, 직접 고른 `아래`·`위`→그대로. 원본은 이 파일을 불러오는 타이틀 메뉴를 주석 처리해 게임 안에서는 부르는 곳이 없다.

## 타이틀 자동 저장 메뉴 (앱 v1.2.2)

- 새 `patches/autosave_menu.rb`: 타이틀 `컨티뉴` 아래에 `자동 저장`을 넣었다. 원본이 일반 전투 뒤에 쓰는 `Save_Auto.rvdata`를 `컨티뉴`와 같은 `Scene_File#do_load`로 불러온다. 파일이 없거나 끝까지 읽히지 않으면 흐리게 표시하고 고를 수 없다.
- 자동 저장은 전투 장면이 닫히기 전에 쓰여 스위치 10 등이 켜진 채 남는다. 불러온 뒤 원본의 전투 종료 정리를 마저 한다. 안 하면 필드에서 적이 거의 나오지 않는다.
- 확인함(PC 코어, 앱 엔진 조건): 파일 없음, 잘림(절반·끝 3바이트), 빈 파일, 쓰레기 파일은 고를 수 없음. 실제 전투 종료 함수로 저장한 뒤 메뉴로 불러와 경험치·승리 횟수·위치가 이어지고 줄거리→필드→적 출현까지 됨. 옵션·게임종료·컨티뉴 줄도 제대로 열림. 전투는 끝까지 치르지 않고 종료 함수를 직접 불렀다.

## 웹 엔진 재빌드 가능성 조사 (2026-12-21)

- 웹 엔진 출처는 `white-axe/mkxp-z-libretro-emscripten`(코어 `white-axe/mkxp-z` libretro 가지). 제작자가 계속 새로 빌드한다. 우리 것은 wasm 43,023,923바이트, 최신은 2026-12-21 42,265,761바이트. 최신 판은 아직 받지 않았고 시험하지 않았다.
- 원 빌드 절차: Ubuntu, Emscripten 4.0.8, WASI SDK 35, meson으로 코어 `.a`를 만들고 RetroArch 1.22.2와 링크한다. 이 PC에는 WSL·Docker·컴파일러가 없다. 시험 빌드는 하지 않았다.
- `checkMailbox` 오류 후보: Emscripten PR 28698(미병합, 2026-12-19)이 다루는 뒤늦은 `Atomics.waitAsync` 콜백. 우리 JS에도 같은 코드가 있다. 다만 시작 시험 13회(원본 7, 후보 6, 그중 8회는 CPU 부하)에서 오류도 뒤늦은 신호도 나오지 않아 원인인지 확인하지 못했다. 제품에 넣지 않았다.
- 새 엔진 시험(2026-12-21 빌드, wasm SHA-256 앞자리 0ff2e80b): JS는 주소값만 다르다. 이어하기, 전투, 복귀, 새 게임과 실제 웹판 빌드 실행 통과. 비교한 전투·상태 화면 13장이 픽셀까지 같다. 일반 플레이 WASM 265.5MiB로 같지만, 같은 프로세스에서 스크립트를 다시 읽는 복귀 때 461.6MiB까지 늘었다(2회 중 2회, 기존 엔진 1회는 265.5MiB). 웹판은 페이지를 새로 열어 이 경로를 쓰지 않는다. 나아진 점이 측정되지 않아 교체하지 않았다.
- JS와 wasm의 짝이 다르면 `start()`가 오류로 끝난다(처음에는 멈춤으로 잘못 봤다). 엔진을 바꿀 때 wasm 주소에도 판을 넣어야 한다.
- `tools/native-harness.mjs`: `ENGINE=폴더`로 엔진을 바꿔 돌리고 메모리 증가 시점을 기록한다.

## 시작 멈춤 자동 복구
- 시작 중 출력이 없으면 30초(그 밖의 단계는 기존 한도), 엔진이 깨지는 오류는 5초 뒤, 시작 오류는 바로 페이지를 새로 연다. 일반 오류가 나도 감시를 끄지 않는다. 앱이 잠든 시간은 세지 않는다.
- 새로 연 뒤에는 화면 전체 안내를 한 번 눌러야 시작한다. 아이폰은 사용자 동작 없이는 AudioContext가 멈춰 있고 엔진도 멈춘다(ab2b1f2). 다음 시도는 두 배로 기다리고, 또 멈추면 안내 대신 진단 기록을 연다. 타이틀 준비가 되면 횟수를 지운다.
- 확인: `STALL=once node tools/web-smoke.mjs stall-once 6`(스레드 묶음 → 35초에 다시 열림 → 누름 → 타이틀, 횟수 삭제), `STALL=twice ...`(시작 오류 → 1초 안에 다시 열림 → 스레드 묶음 → 66초에 기록 열림). vitest 245개 통과.
- 확인 못 함: 실제 아이폰. 범위 밖: 실행기 파일을 받고 컴파일하는 단계의 멈춤.

## 플레이 중 멈춤 안내
- 게임의 2초 간격 갱신 보고(WP_FRAME/WP_RESET)가 15초 끊기면(5초마다 확인) 안내를 띄운다. 엔진이 깨지는 오류 뒤에는 5초. 스스로 다시 열지 않는다. 「이어서 하기」는 소리 장치를 깨우고 5초 기다리며, 안 되면 「게임 다시 열기」를 묻는다. 갱신이 돌아오면 저절로 닫힌다. 일시정지와 앱이 잠든 시간은 세지 않는다.
- 그래픽 끊김 이벤트는 엔진 스레드의 OffscreenCanvas에서만 난다. 화면 쪽 canvas에 걸었던 기존 감시는 작동할 수 없었다. `app/scripts/context-lost.mjs`가 빌드 때 엔진 스레드에 알림을 넣는다.
- 확인(PC, `PLAY=<방식> node tools/web-smoke.mjs`): hang 16초에 안내 → 21초에 다시 열기 → 타이틀, slow 22초 묶음 → 저절로 닫힘, lost 바로 안내 → 다시 시작. PC 크롬에서는 AudioContext가 멈춰도 60FPS로 계속 돌았다.
- 확인 못 함: 실제 아이폰에서의 원인과 효과. 앱이 통째로 종료되는 경우는 알아채지 못한다.

## 버튼 입력 끊김
- 확인한 원인: 손 뗀 신호(pointerup)를 놓치면 그 버튼이 눌린 채 남아 이후 입력이 전달되지 않았다(`PLAY=keys`: 수정 조건 없이 0회, 첫 손가락으로 새로 누르면 다시 전달). 첫 손가락이 닿을 때 남은 눌림을 모두 푼다.
- 감지: `patches/performance.rb`가 새로 눌린 순간(WP_KEY)과 2초 구간의 입력 읽기/화면 갱신 횟수(WP_POLL)를 알린다. 내내 입력을 읽던 구간에 누른 3번이 닿지 않으면 눌린 상태를 풀고, 또 3번이면 안내한다. 다시 닿으면 닫힌다. 게임 묶음의 패치가 바뀌어 **번들 이전 필요**.
- 부정된 가설: 엔진 스레드 우편함의 waitAsync 알림을 모두 잃게 해도 PC에서는 버튼 30번이 모두 닿았다. 이 가정의 복구 코드는 넣지 않았다.
- 못 잡는 것: 버튼은 게임에 닿는데 게임 진행 자체가 막힌 경우. 실제 아이폰 미확인.

## 웹판 파일 하나로 넣기
- 첫 화면은 `DBZ-RPG-WEB.zip` 하나를 고르면 바로 가져온다. 원본+패치 두 개 방식은 접어 두었다. 앱용·원본 ZIP을 잘못 고르면 무엇을 골라야 하는지 알린다. iOS 브라우저에서는 홈 화면 앱과 저장 공간이 다르다고 안내한다.
- `tools/build_web_zip.py`가 기존 웹용 묶음의 글꼴·인코딩 보정을 지금 것으로 바꿔 `local/native/DBZ-RPG-WEB.zip`(약 441MB)을 만든다. 전송 페이지에서만 받는다. 인터넷에 올리지 않는다.
- 확인(PC): `IMPORT=local/native/DBZ-RPG-WEB.zip node tools/web-smoke.mjs import-web 14` 가져오기 → 새 게임 대사까지. 아이폰 미확인.

## 켜지는 동안의 표시
- 아이폰 크롬에서 새로 넣은 뒤 검은 화면 신고(2026-12-21). 원인 미확인. 소리 장치를 처음부터 막은 시작(`MUTED_BOOT=1`)은 PC에서 정상이라 그 가설은 재현되지 않았다.
- 첫 화면(WP_FRAME/WP_RESET)까지 단계, 경과 초, 버전, 마지막 엔진 출력을 화면에 보인다. 40초부터 「기록 보기」. PC에서 첫 화면까지 17초(`LOADING=1`).
- 시작 감시가 첫 화면보다 앞선 `Screen layout ready`에서 끝나 그 뒤의 멈춤을 놓쳤다. 이제 첫 화면까지 감시한다.

## 아이폰 시작 검은 화면의 원인: 스택 넘침 (2026-12-21)
- 사용자 아이폰 기록 2회 모두 `z1field` 준비 약 0.46초 뒤 `RangeError: Maximum call stack size exceeded`로 엔진 스레드가 죽었다.
- 원인: `patches/method_split.rb`가 조각 앞에 `a = b = c = … = nil`을 이름 100개 이상으로 이어 붙였다. 루비 번역기는 이름마다 한 겹씩 재귀한다. 따로 대입하도록 고쳤다. 이 패치가 든 앱 v1.1.4·v1.2.2도 같은 코드였다(XP Pocket 종료의 원인인지는 미확인). 앱은 v1.2.3으로 다시 만들었다.
- 재현: `STACK=60 node tools/web-smoke.mjs`(엔진 스레드 스택을 60%만 남김). 고치기 전 같은 자리에서 같은 오류, 고친 뒤 60%·50%에서 첫 화면까지 정상. 40%는 게임을 읽기 전 엔진 자체에서 넘친다.
- 엔진 스레드 오류를 깨진 오류로 보고 5초 뒤 다시 연다. 오류 내용과 호출 순서를 기록하고 화면에 보인다. `STALL=crash`: 10초에 다시 열림 → 누름 → 시작.
- 뒤늦은 우편함 알림을 무시하는 보호(`app/scripts/engine-guard.mjs`)도 넣었다. 이번 원인과는 별개이고 효과는 미확인.
- 확인: 메서드 나누기 자체 시험 23가지 통과, 앱 v1.2.3으로 전투 공격 연출(적·아군) 정상. 원본 anime_pattern 전체 비교(realcheck)는 612MB를 쓰며 시간 안에 끝나지 않아 하지 못했다. 실제 아이폰 미확인.
