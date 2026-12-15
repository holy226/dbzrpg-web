# QA6 — 앱 전환 후 소리 끊김 (포트 8827)
사용자 아이폰 실기 피드백(이전): "창을 전환하고 다시 돌아가면 소리가 안 나옴". phase5 에서 대응했지만(REPORT-phase5.md, `app/src/audio.ts`) 실기 검증 안 됨.
iOS Safari/PWA 특성: 백그라운드 전환 시 AudioContext 가 'suspended' 또는 **'interrupted'**(iOS 전용 상태) 가 되고, 복귀 후 `resume()` 은 **사용자 제스처 안에서만** 성공하는 경우가 많다. 전화·Siri·다른 앱 오디오로 인한 중단도 있다.
1. 현재 코드가 처리하는 상태/이벤트 점검: visibilitychange, pagehide/pageshow, focus, AudioContext statechange('interrupted' 포함), 복귀 후 첫 터치/패드 입력 때 resume 재시도, RetroArch/Emscripten 이 만든 AudioContext 를 모두 잡는지(여러 개일 수 있음), OpenAL/SDL 오디오 장치 재개.
2. 빠진 경로 보강: 복귀 후 **모든 pointerdown/keydown/gamepad 입력 첫 회**에서 모든 컨텍스트 resume, 'interrupted'→'running' 감시, 그래도 안 되면 화면에 작은 "소리 켜기 — 탭" 안내.
3. 시험: Chrome 에서 가능한 흉내(visibility hidden/visible, AudioContext.suspend 후 사용자 제스처 없이/있이 복귀, statechange 순서) 로 자동 시험. 실제 AudioContext 상태와 오디오 출력 진행(currentTime 증가) 확인.
4. 보고서 REPORT-qa6.md, 시험 통과, 커밋은 지휘자.

## 공통 환경 (병렬 4레인 — 반드시 지킬 것)
- 너는 단일 레인이다. **이 작업 폴더(git worktree) 안만 수정**. 다른 폴더는 읽기만.
- 현재 앱 상태: phase8 적용됨(REPORT-phase8.md) — Hires 2배 + Noto Sans KR 서브셋, 그림자 끔, 기존 번들 자동 이전(`app/src/display-migration.ts`, `display-profile.ts`의 `DISPLAY_PROFILE`).
- 루비 웹 패치를 추가하면 `patches/` 에 **새 파일**로 만들고 preload 목록(`display-profile.ts` 의 preloadScript 구성)에 등록. `DISPLAY_PROFILE` 값은 올리지 말 것(통합 때 지휘자가 올림) — 대신 보고서에 "번들 이전 필요"를 적어라.
- 게임 번들(읽기 전용): `D:/격신프리저2/rpg-web/local/runner/aeth/aetherion.mkxpz` (옛 Galmuri 번들 — 앱이 열면 자동 이전됨). 게임 스크립트: `D:/격신프리저2/rpg-web/local/ko-x/scripts`. 이전 캡처·하네스 예: `D:/격신프리저2/rpg-web/local/feedback/phase8`, `tools/`.
- `app/node_modules` 는 junction. npm install 금지.
- 시험 서버: `cd app && npm run build` 후 `PORT=<내 포트> python tools/serve-phase2.py` (백그라운드) → `http://127.0.0.1:<내 포트>/dbzrpg/`.
- 시험 크롬: CDP `HARNESS_CDP_URL=http://127.0.0.1:9222` 공유(소리 꺼진 상태). 새 context 만들고 끝나면 닫기. 직접 chrome 실행은 EPERM 일 수 있음.
- 시험 크롬 소리 끔 유지. 게임 자산·비번 커밋 금지(`local/`). Game.exe 실행·push·배포 금지.
- `cd app && npm test && npm run build` 통과 유지, 변경 동작엔 자동 시험 추가.
- git 커밋은 권한 문제로 실패할 수 있다 — 실패하면 그대로 두면 지휘자가 커밋.
- 보고서는 한국어, 검증한 것만. 중간에 묻지 말고 끝까지. 빨리.
