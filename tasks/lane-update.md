# 레인 5 — 새 버전이 바로 적용되게 (포트 8805)
사용자 불만: 배포 후 아이폰 홈 화면 앱을 **두세 번 완전히 껐다 켜야** 새 버전이 뜬다. 한 번 열면(또는 앱으로 돌아오면) 바로 새 버전이 되게 한다.

원인(지휘자 분석): `app/public/sw.js` 가 index.html 을 캐시 우선으로 주고, 새 서비스워커는 `skipWaiting` 없이 대기 상태로 남는다. 그래서 1회차: 새 SW 설치·대기, 2회차: 활성화, 3회차: 새 index 사용.

요구:
1. 새 SW 는 설치 즉시 `skipWaiting()`, 활성화 시 `clients.claim()` (이미 있음) 그리고 이전 캐시 정리.
2. 탐색 요청(index.html)은 **네트워크 우선 + 짧은 시간 제한(약 3초) 뒤 캐시 대체** — 온라인이면 항상 최신 index. 오프라인 실행은 계속 돼야 함.
   해시 붙은 assets 는 캐시 우선 그대로. 이름 고정 파일(runner/*.js, *.wasm, fonts, sw.js 자신)은 버전이 바뀌면 새로 받도록.
3. 페이지 쪽: 앱이 열릴 때와 `visibilitychange` 로 돌아올 때 `registration.update()`. 새 SW 가 control 을 가져가면(controllerchange):
   - 게임 시작 전(설정/가져오기 화면) → 즉시 자동 새로고침.
   - 게임 플레이 중 → 진행을 날리면 안 되므로 자동 새로고침 금지. 화면 위에 작게 "새 버전 있음 — 탭하면 다시 시작" 알림만. (저장은 사용자가 하게 둔다)
4. 화면 어딘가(일시정지/저장 관리 쪽이나 시작 화면 하단)에 현재 빌드 버전(짧은 해시/날짜)을 표시해서 사용자가 적용 여부를 알 수 있게.
5. 시험: 두 빌드(버전 A→B)를 같은 포트로 차례로 서빙하며, B 배포 후 **페이지 한 번 다시 열기만으로** B 가 뜨는지 자동 시험(Playwright). 오프라인(네트워크 차단) 재실행 시 A/B 중 캐시본으로 열리는지도. 플레이 중엔 자동 새로고침이 안 되는지도.
6. 보고서 `REPORT-lane-update.md`.
## 공통 환경 (병렬 레인 — 반드시 지킬 것)
- 너는 4개 병렬 레인 중 하나다. **이 작업 폴더(git worktree) 안만 수정**한다. 다른 폴더(`D:/격신프리저2/rpg-web`, 다른 lane 폴더)는 읽기만.
- 게임 번들(읽기 전용, 복사해서 이 폴더 `local/` 에 둬도 됨): `D:/격신프리저2/rpg-web/local/runner/aeth/aetherion.mkxpz`
  추출 스크립트: `D:/격신프리저2/rpg-web/local/ko-x/scripts`. 이전 보고서/스크린샷: `D:/격신프리저2/rpg-web/local/feedback`.
- `app/node_modules` 는 본 저장소로 연결(junction)돼 있다. npm install 금지.
- 시험 서버: `npm run build` (app/) 후 `PORT=<내 포트> python tools/serve-phase2.py` 를 백그라운드로 → `http://127.0.0.1:<내 포트>/dbzrpg/`. 다른 레인 포트 쓰지 말 것.
- 시험 크롬: CDP `HARNESS_CDP_URL=http://127.0.0.1:9222` 공유(새 context 만들어 쓰고 끝나면 닫기, 다른 탭 건드리지 말 것). 50MB 넘는 번들 업로드는 CDP로 안 되므로 `tools/mem-probe.mjs` 처럼 chrome.exe 를 직접 launch(`C:/Program Files/Google/Chrome/Application/chrome.exe`, user-data-dir 은 이 폴더 local/ 아래 새로)해서 `#bundle` 파일 입력으로 가져온다.
- 게임 자산·비번·폰트 바이너리 커밋 금지(`local/`). Game.exe/DLL 실행 금지. push/배포 금지.
- 시험: `cd app && npm test && npm run build` 통과 유지. 변경한 동작은 자동 시험을 추가.
- 완료 시 이 폴더 브랜치에 커밋(`Co-Authored-By: Codex <noreply@openai.com>`)하고 보고서를 한국어로. 검증한 것만 주장, 못 한 것은 못 했다고.
- 중간에 묻지 말고 스스로 판단해서 끝까지.
- (참고) 이 worktree 에서는 git 커밋 권한이 없을 수 있다. 실패하면 커밋하지 말고 그대로 두면 지휘자가 커밋한다.

## 추가 요구 (사용자: "게임 껐다 켤 필요 없이 격신프리저처럼 자체 새로고침 기능 넣어")
참고 구현(읽기 전용): `D:/격신프리저2/web/src/update.ts` (watchUpdate/checkUpdate) 와 `D:/격신프리저2/web/src/main.ts` 582~620행(refreshApp/applyUpdate, visibilitychange 때 update()).
- 일시정지/「저장 관리」(★) 메뉴와 시작 화면에 **「새 판 확인 (새로고침)」** 버튼: 누르면 서버에서 새 판을 찾고
  - 있으면 받아서 적용하고 앱 안에서 스스로 새로고침(사용자가 앱을 끄고 켤 필요 없음). 게임 중이면 새로고침 전에 "저장 안 한 진행은 사라집니다 — 계속?" 확인.
  - 없으면 "이미 최신 판입니다 (버전)" 알림.
  - 서버에 닿지 않으면 "서버에 닿지 않습니다".
- 메뉴에 현재 판(빌드 시각/해시) 표시.
- 앱으로 돌아올 때 새 판이 받아져 있으면: 게임 시작 전이면 자동 새로고침, 게임 중이면 알림만(진행 보호).
