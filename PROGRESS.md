# 진행 기록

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
