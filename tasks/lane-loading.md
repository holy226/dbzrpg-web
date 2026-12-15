# 레인 2 — 게임 내 로딩 속도 (포트 8802)
아이폰 실기 피드백: "게임 내 로딩이 좀 느리다". phase4 에서 OPFS 읽기 캐시(64KiB×8 LRU, app/scripts/opfs-read-cache.mjs)로 장면 로드 13.9s→6.3s 까지 줄였다.
목표: 장면 전환·전투 진입·메뉴 열기 등 게임 안 대기 시간을 더 줄인다.
1. 측정부터: 어떤 파일 읽기/디코드/스크립트가 시간을 먹는지 계측(읽기 횟수·바이트·시간, 프레임 멈춤). 대표 구간 3개 이상(타이틀→필드, 필드→전투 또는 메뉴, 맵 이동) 전후 수치.
2. 개선 후보 예: 캐시 크기/블록 조정, 자주 쓰는 자산 메모리 선적재(아이폰 메모리 한도 고려 — WASM 약 600MB 쓰는 중이니 추가는 신중히), 번들 안 파일 배치, 오디오 디코드 비용 등. 효과가 측정으로 확인된 것만 남긴다.
3. 보고서: `REPORT-lane-loading.md` (전후 수치표 포함).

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
