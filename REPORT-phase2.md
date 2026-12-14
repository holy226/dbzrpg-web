# phase2 보고서 — PWA 구현, 정상 암호 ZIP 시험 대기

2026-12-15. `app/`에 Vite + TypeScript PWA를 구현했다. 시험 전용 Chrome(CDP 127.0.0.1:9222), 390×844 터치 환경, 로컬 `/dbzrpg/` 경로에서 파일 가져오기·게임 실행·저장·백업/복원·오프라인 재실행을 시험했다. **정상 비밀번호를 사용한 원래 암호 ZIP 전체 시험은 `KO_PATCH_PW`가 없어 미완료다.** 따라서 phase2 요구 사항 전체가 검증됐다고 주장하지 않는다. `REQUESTS.md`에 재시험 요청을 남기고 이 단계에서 멈춘다. 커밋·배포는 하지 않았다.

## 구현

| 파일 | 역할 |
|---|---|
| `app/src/archive.ts` | ZIP 중앙 디렉터리, UTF-8/Shift_JIS/Unicode Path, ZipCrypto, deflate/CRC, RGSSAD v1, ZIP_STORED 출력 |
| `app/src/marshal.ts`, `bundle.ts` | Scripts 전용 Marshal과 phase1 패치 생성. 174개 중 DLL 의존 4개를 교체하고 Main 앞 글꼴 항목을 넣어 175개로 만든다. 나머지 170개는 보존한다. |
| `app/src/import.worker.ts` | 사용자 파일 변환 Worker. 133MB 패치 archive는 조각 복호화/압축 해제 후 OPFS 임시 파일로 보관한다. |
| `app/src/storage.ts` | OPFS 우선/IndexedDB 대체, 게임 조각 기록, 성공한 결과만 활성 게임으로 교체, 세이브 백업 경로 제한 |
| `app/src/runner.ts`, `audio.ts` | Nostalgist **0.20.2 고정**, 제공 코어, 시연과 같은 OPFS 마운트/저장 식별자, 복원 중 동기화 차단, 실제 AudioContext 재개 |
| `app/src/controls.ts`, `main.ts`, `style.css` | 한국어 파일 선택/암호 입력, 4:3 화면, 터치 패드, 표준 Gamepad API, 저장 관리 |
| `app/public/sw.js`, `app/scripts/build.mjs` | 단일 서비스워커로 COOP/COEP와 앱 전체 오프라인 캐시. 빌드 해시별 캐시와 상대 경로 배포 |

처음 가져오기는 원본 ZIP + 한국어 패치 ZIP 또는 phase1 웹 패치가 적용된 `.mkxpz`를 선택한다. 비밀번호는 제출 직후 입력 칸에서 지우며 저장소·로그에 기록하지 않는다. 출력은 1MiB 단위로 기록한다. ZIP 로컬 헤더에도 CRC/크기를 확정하도록 두 번 읽으며, 전체 400MB 입력/출력을 한 번에 배열로 만들지 않는다. OPFS가 없는 경우 게임과 세이브는 IndexedDB에 보관한다. 해당 경로의 게임 실행은 MEMFS 메모리 부담이 커 실기기 검증이 필요하다.

화면 원본은 640×480이며 세로 화면에서 비율을 유지한다. 390px viewport 시험에서 표시 영역은 366×274.5px였다. `navigator.storage.persist()`를 요청한다. 실제 데이터 보존은 브라우저 정책에 따르므로 사이트 데이터 삭제/홈 화면 아이콘 제거까지 보존한다고 안내하지 않는다. 게임 세이브 ZIP 백업을 제공한다.

입력 전체 대응표와 게임패드 표준 버튼 번호는 `app/README.md`에 있다. 중요한 차이는 가상 A 결정→RGSS C/RetroPad A/z, C 고속→RGSS A/RetroPad X/Shift, X 메뉴→RGSS X/RetroPad Y/a다. Y/Z는 L3/R3(s/d)에 대응한다. RetroArch 기본 물리 버튼 바인딩을 비워 앱의 Gamepad API 경로와 중복되지 않게 했다.

## 실행 방법

설치·다운로드 없이 제공된 패키지만 사용했다.

```powershell
cd app
npm.cmd run dev
npm.cmd test
npm.cmd run typecheck
npm.cmd run build
```

개발 서버는 8792번이다. 빌드 정적 사이트의 하위 경로 시험은 저장소 루트에서 다음과 같이 실행한다.

```powershell
python tools/serve-phase2.py
# http://127.0.0.1:8794/dbzrpg/
```

`dist/`는 상대 경로로 빌드한다. 서비스워커는 실행기 JS/WASM·글꼴·해시가 붙은 앱/Worker 파일을 모두 캐시한다. 새 서비스워커는 기존 창이 닫힐 때까지 기다리므로 열린 구 앱의 Worker 캐시가 사라지지 않는다. 게임/세이브는 이 캐시와 분리된다. 실제 배포는 하지 않았다.

## 직접 확인한 것

| 시험 | 결과와 증거 |
|---|---|
| 단위 시험 | vitest 스레드 모드 **15개 통과**. ZIP CRC/암호/스트리밍, Marshal, 174→175 패치와 미교체 항목, INI, 키 대응, 다중 입력, 빠른 탭, 복원 후 이전 세이브 덮어쓰기 방지 등을 검사했다. |
| phase1 회귀 | 기존 Python 시험 **14개 통과**. |
| 실제 저장 API | Chrome OPFS/IndexedDB **9개 통과**. 성공한 게임만 교체, 중단 때 기존 게임 보존, 세이브 경로/복원. `local/feedback/phase2/storage-tests.json` |
| 서비스워커 갱신 | 이전 즉시 활성화 방식은 열린 구 앱의 캐시를 지워 실패함을 재현했다. 수정 후 업데이트 대기 + 구 Worker 오프라인 실행 통과. `local/feedback/phase2/sw-update-tests.json` |
| 실제 암호 ZIP의 잘못된 암호 | 원래 396,607,872바이트 원본 ZIP과 133,832,821바이트 암호 패치 ZIP을 선택하고 거부됨을 확인했다. 실제 비밀번호는 사용하지 않았다. `local/feedback/phase2/import-password-error.json`, `.png` |
| 브라우저 내 묶음 생성 | 실제 원본 ZIP + `local/kopatch` 두 파일로 만든 **암호 없는 시험 ZIP**으로 생성했다. 처음 생성한 결과는 1,248항목, 전체 CRC 통과, phase1과 파일 이름/게임 리소스가 같았다. 차이는 패치 압축/줄바꿈 3항목뿐이었다. 이후 소스 줄바꿈을 LF로 통일했다. `local/feedback/phase2-converter/bundle-verification.json`. 이것은 원래 암호 ZIP의 정상 암호 시험을 대체하지 않는다. |
| 모바일 화면과 게임 | 제공 `.mkxpz`를 파일 입력으로 OPFS에 넣고 한글 타이틀→오프닝→필드→게임 메뉴→저장을 확인했다. `local/feedback/phase2-final/final-game-menu.png`, `final-save-slots.png`, `final-saved.png` |
| 실제 게임 백업 | 게임에서 만든 Save1.rvdata(167,212바이트)와 WebSettings.ini(63바이트)를 앱 메뉴로 내보냈다. ZIP CRC 통과. `local/feedback/phase2-final/save-backup-verification.json`, `saves.zip` |
| 복원/오프라인 재실행 | 새 실행에서 그 백업을 가져온 뒤 네트워크를 끄고 앱을 다시 열었다. 저장 슬롯→저장 당시 줄거리→필드를 불러왔다. 다시 내보낸 두 파일의 SHA-256이 원래 백업과 일치한다. `local/feedback/phase2-lifecycle/lifecycle-restored.png`, `lifecycle-offline-ready.png`, `offline-title-menu2.png`, `offline-field-settled.png`, `verification.json` |
| 일시정지/재개 | 최신 `noExitRuntime` 설정으로 일시정지·재개·복원·새로고침을 실행했다. 이 최종 시험의 `browser-console.txt`에는 pageerror/Aborted/memory access 오류가 없다. |
| 소리 | Chrome의 실제 AudioContext가 running, 96,000Hz realtime임을 CDP로 확인했다. `local/feedback/phase2-final/audio-contexts.json`. 음악 청취 품질과 iPhone 소리는 확인하지 않았다. |
| 게임패드 | 표준 Gamepad API 버튼 13(아래)과 0(결정)을 주입해 필드의 메뉴 선택→메뉴 열기를 확인했다. `local/feedback/phase2-lifecycle/gamepad-field-menu-select.png`, `gamepad-field-menu-open.png`. 실제 8BitDo 연결은 시험하지 않았다. 전체 대응은 단위 시험으로 검사했다. |
| 자료 제외 | `app/public/`에 .mkxpz/.rgss2a/.rvdata/EXE/DLL/게임 ZIP과 Data/Graphics/Audio가 없음을 검사했다. `local/`, `app/node_modules/`, `app/dist/`의 git 제외도 확인했다. |

스크린숏은 입력 직후 페이드 중인 경우가 있으므로 파일 이름만으로 필드 도착을 판단하지 않는다. 재실행 검증은 저장 슬롯, 줄거리 화면과 백업 해시 일치를 함께 근거로 한다. 전투·전체 시나리오·엔딩은 이번 시험 범위가 아니다.

## 대사 앞 물음표 분석

두 문제 장면의 실제 한글 패치 원문은 `Data/Map007.rvdata`의 **전각 물음표 U+FF1F(UTF-8 EF BC 9F)**다. `？「글쎄…」`와 `？「카카로트, 이 별의 상태는 뭐냐!`로 들어 있다. Galmuri11 cmap에 `uniFF1F`와 전각 공백 `uni3000`이 모두 있다. 누락 글꼴이나 깨진 공백이 아니라 정체를 숨긴 화자 표기이므로 원문을 바꾸지 않았다. 증거: `local/feedback/phase2/glyph-source.json`의 Map007 offset 246850/250515 주변 바이트.

## 시험 중 고친 실행기 연동 문제

- 게임패드 인덱스 -1에서 WASM 메모리 오류를 재현했다. 유효 인덱스 0과 명시적인 바인딩 해제로 바꿨다.
- Nostalgist의 pause C 명령은 이 스레드 실행기에서 GL/메모리 오류를 일으켰다. JS 메인 루프 pause/resume을 사용하며, 멈춘 뒤 런타임이 종료되지 않도록 `noExitRuntime: true`를 설정했다.
- WasmFS OPFS에는 MEMFS/IDBFS용 `FS.syncfs`가 없다. OPFS는 게임의 File.close 기록을 사용하고, MEMFS 대체 경로만 백업 저장한다.
- IndexedDB 주기 동기화가 복원한 슬롯을 이전 실행기 값으로 덮지 않도록 중지·직렬화·진행 중 쓰기 대기를 구현했다. 회귀 시험 실패 후 수정하여 통과했다.
- 서비스워커 즉시 교체/구 캐시 삭제 문제를 실제 Chrome에서 실패→수정→통과로 검증했다.
- Worker 종료 전에 임시 패치 파일 정리를 마치도록 했다. 변환 실패 시 활성 게임을 교체하지 않는다.

초기 실패 로그/스크린숏은 `phase2/`, `phase2-converter/`, `phase2-converter2/`, `phase2-final/`에 남아 있다. 최신 저장 수명 주기 판정은 **`local/feedback/phase2-lifecycle/`**를 기준으로 한다.

## 라이선스와 배포 전 검토

Nostalgist/fflate/coi-serviceworker MIT, Galmuri OFL과 원문 고지를 `app/public/licenses/`에 넣었다. **시연 사이트의 COPYING은 Unlicense지만, mkxp-z의 COPYING과 input-retro.cpp는 GPL-2.0-or-later다.** 따라서 실행기 전체를 Unlicense라고 고지하지 않았다. GPL 원문과 이 차이를 NOTICE에 명시했다. 제공 WASM에 포함된 RetroArch/Ruby/SDL/FreeType 등 종속성의 전체 고지와 정확한 대응 소스 제공 방식은 배포 전에 Claude가 검토해야 한다. 추가 패키지를 설치하거나 라이선스 자료를 인터넷에서 다운로드하지 않았다.

## Claude가 마저 확인할 것

1. `KO_PATCH_PW`를 시험 프로세스 환경변수로만 주입하고 **원래 암호 ZIP → 앱 내 생성 → 실행**을 끝까지 시험한다. 비밀번호는 문서/채팅/명령 인수에 적지 않는다. 명령은 `node tools/harness-phase2.mjs --zips`이며 기본 URL은 8793번이므로 위 하위 경로 서버를 쓰면 `PHASE2_URL=http://127.0.0.1:8794/dbzrpg/`도 설정한다. `PHASE2_OUT`으로 증거 폴더를 지정할 수 있다.
2. 실제 iPhone Safari/홈 화면 PWA에서 최초 파일 선택, 저장 공간 부족, 화면/회전/안전 영역, 최초 터치와 복귀 후 소리, 오프라인, 앱 종료 후 재실행, 저장/백업을 확인한다. Chrome viewport 시험은 Safari 실기기 시험을 대신하지 않는다.
3. 실제 8BitDo 표준 모드에서 A/B/C/X/Y/Z/L/R, 스틱/십자, 동시 터치, 연결 해제를 확인한다.
4. iPhone에서 400MB급 변환과 WASM 실행의 메모리를 확인한다. OS 강제 종료 때 남은 임시 파일의 자동 회수, 브라우저 프로세스 재시작, 저장소 축출까지는 시험하지 않았다.
5. 라이선스 고지/대응 소스와 git diff/status/게임 자료 제외를 검토한 뒤 커밋·배포한다. 기존 미추적 `.claude/`는 이번에 수정하지 않았다.

정상 암호 ZIP과 실기기 미확인 항목을 남긴 상태로 이 보고서를 제출하고 멈춘다. 다음 단계는 시작하지 않는다.
