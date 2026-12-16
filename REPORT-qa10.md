# QA10 — 기술 연출 HP·KI 숫자 배경 수정

## 결과

실제 mkxp-z 웹 코어에서 아군과 적 양쪽의 검은 숫자 상자를 재현하고 수정했다. 글꼴·크기·숫자 위치는 유지했다. 상태·카드·상점·전투 상단 화면은 전후 전체 1280×960 픽셀 변경 0을 확인했다.

## 원인과 수정

`Scene_Db_Battle_Anime#output_status`는 상태칸을 `set_skn_color(1)`로 채우지만, `WebTextRefinements::Blit#blt`가 연속 숫자를 조판하면서 `clear_rect`로 그 바탕까지 지웠다. 창 opacity가 0이라 투명해진 부분 뒤의 검정 화면이 보였다. 실제 삭제 직전 RGBA는 `(255,216,160,255)`, 직후 알파는 0이었다. 아군 8건과 스카우터를 활성화한 적 4건 모두 같은 경로였다.

새 `patches/battle_number_background.rb`는 연출의 `output_status` 실행 동안 해당 contents에만 바탕색을 설정한다. 숫자 조판 내부(`@web_drawing_digits`)의 지우기를 같은 색 채우기로 처리하고, 정상 종료·예외 모두 이전 설정을 복원한다. 다른 창과 일반 clear_rect는 기존 동작을 유지한다. `display-profile.ts`의 공통 preload에 등록했다.

**DISPLAY_PROFILE은 유지했다. 번들 이전 필요.** 통합 시 프로필을 올려 기존 설치 번들에도 새 패치를 반영해야 한다.

## 실행 증거

모든 증거는 커밋하지 않는 `local/feedback/qa10/` 안에 있다.

- `before/after-anime-real1.png`, `before/console-live.txt`: 제품 수정 전 실제 코어 최초 재현. 양쪽 검은 상자와 배경 알파 255→0 확인.
- `before-final/`, `after-final/`: 같은 계측으로 상태·카드·상점·전투 상단 각 1장 및 실제 오토 전투 연출 8/40/90프레임 3장, 각각 총 7장. 대조군은 새 Status 래퍼만 비활성화했다.
- `after-final/console-live.txt`: 숫자 삭제 12건 모두 배경색 `(255,216,160,255)` 유지. 일반 지우기, 숫자 배경과 범위 복원, 예외 시 범위 복원 코어 자동 시험 3개 PASS. 대조군에서는 숫자 배경 시험이 `numeric background erased`로 실패함을 확인했다.
- `before-final/result.json`, `after-final/result.json`: done=true, errors=[], savesUnchanged=true. 시험 세이브·설정 SHA-256 보존. Chrome `--mute-audio` 인자 확인, 독립 context 종료.
- `comparison.json`: 상태·카드·상점·전투 상단 각 변경 픽셀 0. 연출 화면은 프레임에 따른 얼굴/아이콘 차이도 있으므로 전체 화면 동일성은 주장하지 않는다.
- `after-anime-realN-before-zoom.png`, `after-anime-realN-after-zoom.png`: 하단 상태칸 확대 비교(N=1,2,3). 원본 크기 캡처도 각 실행 폴더에 보존.
- `npm-test.txt`: 26파일 190시험 통과. `typecheck.txt`: tsc 종료 코드 0(출력 없음). `build.txt`: 빌드 통과.

초기 수정 후 계측은 prepend 메서드를 alias로 감싼 시험 코드 때문에 재귀 예외가 발생했다(`after/`). 계측도 prepend/super 방식으로 고쳐 최종 두 실행은 예외 없이 완료했다. 최초 앱 테스트의 preload 기대 목록 3개 실패도 새 패치 목록 반영 후 해소했다. 이 실패 기록은 최종 성공과 구분해서 보존했다.

## 재검증

PowerShell에서 `npm.cmd`, `npx.cmd`를 사용한다(기본 npm.ps1 실행 정책 제한).

```powershell
cd app
npm.cmd test
npx.cmd tsc --noEmit -p .
npm.cmd run build
cd ..
python tools/qa10-prepare.py --before
$env:QA10_RUN='before-final'; node tools/qa10-harness.mjs
python tools/qa10-prepare.py
$env:QA10_RUN='after-final'; node tools/qa10-harness.mjs
python tools/qa10-verify.py local/feedback/qa10/before-final --expect-broken
python tools/qa10-verify.py local/feedback/qa10/after-final
python tools/qa10-compare.py
python tools/qa7-prepare.py
```

8821 서버·공유 9222 Chrome 사용. `qa10-prepare.py`는 QA7 probe를 임시 교체한 뒤 원복한다. 이번 작업 끝에도 `tools/qa7-probe.rb` 원복 및 `python tools/qa7-prepare.py` 재실행을 완료했다. 실제 검증 범위는 저장된 파티·상점·시드 7 전투와 Hires 2배 Chrome 코어다. iPhone Safari 실기기나 모든 게임 분기를 검증한 것은 아니다.

## 인계

게임 원본·추출물은 local 밖으로 복사하거나 추적하지 않았다. Game.exe/DLL 실행, push, 배포는 하지 않았다. QA10에서 멈춘다. 커밋 결과는 아래에 기록한다.

커밋을 위해 지정 파일만 `git add`했으나 종료 코드 1로 실패했다. 오류: `D:/격신프리저2/rpg-web/.git/worktrees/rpg-web-int2/index.lock: Permission denied`. 현재 권한으로 다른 폴더의 Git 메타데이터를 수정할 수 없어 커밋은 생성하지 못했다. 권한 우회 없이 변경 파일을 작업 폴더에 남겼다. 지휘자가 위 파일을 검토 후 커밋해야 하며, 커밋 메시지 끝에 `Co-Authored-By: Codex <noreply@openai.com>`을 넣어야 한다. 기존 미추적 `docs/superpowers/`는 이번 작업과 무관하며 그대로 두었다.
