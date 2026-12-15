# lane-update — 앱 즉시 갱신과 「새 판 확인」

작성일: 2026-12-15. 작업 브랜치: `lane/update`. 기준 커밋: `989a320`.

## 구현

- 새 서비스워커는 전체 앱 캐시 설치가 끝나면 `skipWaiting()`하고, 구 해시 자산을 이관·구 캐시를 정리한 뒤 `clients.claim()`한다.
- HTML 탐색은 HTTP 캐시를 우회한 네트워크 우선이다. 3초 초과, 통신 실패, HTTP 오류 때 설치가 완료된 판의 HTML을 사용한다. 새 HTML을 구 판 캐시에 덮어쓰지 않아 오프라인 자산과 판이 섞이지 않는다.
- 해시 자산은 캐시 우선이다. 고정 이름 실행기 JS/WASM·글꼴은 새 판 설치 때 다시 받는다. 워커 자체 갱신은 `updateViaCache: 'none'`을 사용한다.
- 앱 시작과 화면 복귀 때 `registration.update()`한다. 시작 전 새 워커가 제어하면 자동 새로고침하고, 게임 시작 처리 중·실행 중에는 상단 알림만 표시한다.
- 시작 화면과 ★ 저장 관리 메뉴에 **「새 판 확인 (새로고침)」** 및 현재 판을 표시한다. 새 판 설치·활성화를 기다린 뒤 앱 안에서 적용한다. 최신 판/서버 연결 실패/설치 실패를 구분해 안내한다.
- 게임 중 수동 적용과 상단 알림 탭은 **「저장 안 한 진행은 사라집니다 — 계속?」** 확인을 거친다. 취소하면 진행을 유지하고 새 판이 준비됐다는 안내를 남긴다.
- 빌드 입력 해시는 워커와 고정 파일 변경까지 포함한다. 페이지와 워커에 같은 판·빌드 시각을 주입한다. 최종 일반 빌드 표시 판: `28f9c18fd5e76c5c`.
- 구 워커를 새 판으로 오인하는 재시작은 빌드 시각 비교와 세션별 판 조합 제한으로 막는다. 실제 제어권 교체와 수동 적용은 되돌리기 판도 허용한다.

## 실행 검증

| 검증 | 결과 | 증거 (`local/feedback/lane-update/` 아래) |
|---|---|---|
| 기존 단위시험 기준 | 64개 통과 | 진행 기록 |
| 최종 `npm.cmd test` | 12개 파일, 88개 통과 | `unit-tests.txt` |
| `npm.cmd run typecheck` | 종료 0 | `typecheck.txt` |
| `npm.cmd run build` | 종료 0 | `build.txt` |
| 실제 A/B 빌드, 같은 8805 포트 | 브라우저 9/9 통과 | `results-full.json`, A/B 빌드 로그 |
| A 설치 후 B로 전환하여 한 번 다시 열기 | 화면·제어 워커 B, 이전 앱 캐시 정리 | `one-reopen-a-to-b.png`, 결과 JSON |
| 네트워크 차단 뒤 재열기 | 캐시 B로 실행 | `offline-reopen-b.png` |
| 서버 탐색 응답 6초 지연 | 약 3.54초에 캐시로 표시 | `slow-navigation-cache-fallback.png`, 결과 JSON |
| 시작 화면 복귀/수동 확인 | B 자동 적용 | `foreground-update-at-setup.png`, `manual-update-at-setup.png` |
| 최신 판 / 서버 연결 불가 | 서로 다른 안내, 문서 유지 | `initial-and-latest.png`, `manual-offline.png` |
| 시작 버튼 클릭 후 비동기 준비 중 | 자동 재시작 없음, 알림 취소/수락 검증 | `starting-protection-and-notice-confirm.png` |
| 실제 번들로 실행기를 시작한 상태 | 새 워커 B가 제어해도 페이지 A 유지, 메뉴 취소/수락 검증 | `running-update-deferred.png`, 결과 JSON |
| 최종 일반 빌드 + 지정 Python 정적 서버 | 현재 판·최신 안내·격리·활성 워커 확인, 페이지 오류 0개 | `production-smoke.json`, `production-smoke.png` |

Chrome 158의 독립 컨텍스트를 사용했다. 직접 Chrome 실행은 `spawn EPERM`으로 막혀 공용 CDP에 새 컨텍스트를 만들었다. 기존 탭은 조작하지 않고 해당 컨텍스트만 무음 처리했다. 원본 번들 441,422,259바이트는 읽기 전용 경로에서 파일 입력으로 가져왔다. 게임 EXE/DLL은 실행하지 않았다.

복귀 이벤트는 합성 `visibilitychange`, 시작 중 경계는 저장소 지속 권한 요청을 지연해 재현했다. 공유 CDP가 확인 창을 먼저 닫아, 브라우저 시험에서는 `window.confirm` 경계의 응답만 취소/수락으로 지정하고 실제 버튼·문구·재시작 여부를 검사했다. 고정 파일 갱신은 시험 서버 응답에만 넣은 A/B 주석과 긴 HTTP 캐시 설정으로 확인했다.

최종 A/B 시험 뒤에는 수동 취소 상태에 남던 ‘받는 중’ 안내를 ‘새 판이 준비됐습니다’로 바꾸는 문구 전환을 추가했다. 이 회귀도 실패 후 수정했으며 최종 88개 단위시험·형 검사·일반 빌드에 포함된다.

## 발견한 문제와 수정

1. 최신 HTML과 구 워커가 공존할 때 자동 reload가 반복될 수 있었다. 실패 시험 후 빌드 시각·세션 판 조합 제한을 추가했다. 증거: `page-stale-worker-red.txt`, `page-loop-red.txt`.
2. 삭제된 구 캐시가 구 워커의 늦은 조회로 다시 생길 수 있었다. 조회에서 `caches.open`을 제거하고 읽기 전용 `caches.match`를 사용했다. 새 제어권에서는 오프라인 준비 상태도 다시 확인한다. 증거: `retired-cache-red.txt`와 최종 전체 시험.
3. 브라우저 시험의 페이지 offline 설정만으로는 SW 갱신 통신까지 막히지 않았다. 서버 소켓 차단을 함께 적용했다. 비동기 워커 준비 검사도 실제 활성화 완료·대기 워커 없음까지 기다리도록 보완했다. 실패 실행은 `results-first-failure.json`, `results-second-failure.json`, `results-cache-race.json`에 보존했다.
4. 독립 검토에서 미해결 Critical/Important는 없었다. 후속 브라우저 검증 중 발견한 캐시 조회 경합은 추가 회귀 시험으로 수정했다. 검토 기록: `review.md`.

## 확인 범위와 한계

- 실제 iPhone Safari 홈 화면 앱과 Bluetooth 기기 검증은 하지 못했다.
- 실제 번들 가져오기, 실행기 시작 완료, 앱의 `running` 상태에서 자동 재시작 금지·취소·수락은 확인했다. 별도 전경 시험에서도 15/30/45/60초 동안 문서는 보이는 상태였지만 게임 캔버스는 검정이었다. 타이틀/필드 플레이 화면 확인으로 간주하지 않는다. 추가 시험의 갱신 보호 항목은 1/1 통과, 페이지 오류 0개다. 증거: `results-gameplay.json`, `running-60s.png`. 검정 화면 원인은 이번 변경에서 확정하지 못했다.
- 이번 A/B는 실행기 코어가 같은 빌드다. 향후 서로 호환되지 않는 코어 교체가 정확히 게임 시작과 겹치는 조합은 검증하지 않았다.
- 열린 구 페이지의 지연 Worker를 보호하려고 이전 해시 JS/CSS 등 작은 자산을 현재 캐시에 승계한다. 여러 차례 갱신하면 이 자산이 누적될 수 있으며, 고정 이름의 대용량 WASM은 중복 승계하지 않는다.
- 기존 배포본의 페이지에는 갱신 이벤트 처리와 수동 버튼이 없다. 그 구 페이지에 새 기능을 소급 주입할 수 없으므로 **첫 도입 전환은 추가 재열기가 필요할 수 있다**. 검증한 한 번 재열기 보장은 이번 갱신 로직이 포함된 A→B에 대한 것이다. 구 페이지의 게임 진행 보호를 위해 강제 탐색은 넣지 않았다.
- 테스트 시의 빌드 시각은 서로 비교 가능한 같은 PC 시각이다. 다른 빌드 머신의 시계가 뒤로 간 경우 시작 시 자동 비교가 보수적으로 동작할 수 있으나 실제 controllerchange와 수동 확인은 판 차이로 처리한다.

## 재실행

```powershell
cd app
npm.cmd test
npm.cmd run typecheck
npm.cmd run test:update
npm.cmd run build
```

`test:update`는 8805 포트와 `local/feedback/lane-update/`의 시험 산출물을 사용한다. 기본은 A/B 빌드와 실제 번들 시험 전체다. 공유 설치를 읽기 전용으로 재사용하며 `npm install`하지 않는다. 과거 `tools/test-phase2-sw.mjs` 진입점도 새 정책의 시험을 실행한다.

## 인계

게임 자료·스크린숏·빌드 결과는 `local/` 또는 제외된 `app/dist/`에만 있다. 새 게임 자료나 폰트 바이너리 변경은 없다. 미추적 작업 지시 `tasks/lane-update.md`는 수정하거나 스테이징하지 않는다. push·외부 배포·저장소/계정 생성·결제는 하지 않았다.

- 최종 일반 빌드를 `PORT=8805`의 `tools/serve-phase2.py`로 열어 화면을 직접 확인했다. 현재 판 `28f9c18fd5e76c5c`, 최신 안내, 오프라인 준비 완료, `crossOriginIsolated=true`, 워커 `activated`, 페이지 오류 0개였다.
- `git diff --check`에서 공백 오류가 없었다. `local/`과 `app/dist/` 제외, 추적된 `local/` 파일 없음, 지정 커밋 이메일을 확인했다. 사용자 작업 지시 파일은 그대로 남긴다.
- 지정 14개 파일만 `git add`했으나 `D:/격신프리저2/rpg-web/.git/worktrees/rpg-web-lane5/index.lock` 생성이 `Permission denied`로 실패했다(종료 128). 스테이징·커밋은 미완료이며 권한을 우회하지 않았다. 증거: `local/feedback/lane-update/git-add.txt`.
- 시험 컨텍스트와 8805 서버를 종료했다. 변경 파일과 워크트리를 보존하고 이 단계에서 멈춘다.

지휘자가 검토 후 권한이 있는 환경에서 실행할 커밋 명령:

```powershell
git add -- PROGRESS.md REPORT-lane-update.md app/package.json app/public/sw.js app/scripts/build.mjs app/scripts/build.test.mjs app/scripts/service-worker.test.mjs app/src/main.ts app/src/style.css app/src/app-update.ts app/src/app-update.test.ts tools/test-phase2-sw.mjs tools/test-lane-update.mjs docs/superpowers/plans/2026-12-15-lane-update.md
git commit -m "feat: refresh app updates safely in one reopen" -m "Co-Authored-By: Codex <noreply@openai.com>"
```
