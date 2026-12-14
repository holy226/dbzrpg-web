# Claude 수행 요청 — phase1

Codex는 인터넷·브라우저·git을 실행하지 않았다. 시험용 묶음 생성과 오프라인 검사만 마쳤다.

## 1. 새 묶음 반영 (먼저)

- 경로: `local/runner/aeth/aetherion.mkxpz`
- 크기: `441418422` 바이트
- SHA-256: `787fe9c2a86ec1cbf06ef1fba6ef76774c7e3d27dd86fa74235f6b62f10093df`
- 기존 `local/runner/dbzrpg-ko.mkxpz`는 변경하지 않았다.
- 사이트 소스 `local/runner-src/site/nostalgist/src/main.ts`의 `fetchWithCache`는 URL·빌드 시 해시·크기로 IndexedDB/OPFS 캐시를 복원한다. 디스크 묶음만 교체하면 기존 한글판 캐시를 읽을 수 있다.
- 빌드의 `VITE_GAME_SIZE`/`VITE_GAME_HASH`를 위 값으로 갱신하거나, 개발자 도구에서 해당 게임 URL의 IndexedDB 캐시 레코드와 그 게임 OPFS 파일만 무효화하라. `saves/`와 `states/` 및 전체 사이트 데이터를 지우지 말 것.
- 실행기 assets와 코어 바이너리는 Codex가 변경하지 않았다. 런타임 배포나 공개 호스팅은 요청하지 않는다.

## 2. PC 브라우저 회귀 시험

```powershell
python -m http.server 8790 --bind 127.0.0.1 -d local/runner/aeth
```

1. http://localhost:8790/ 에서 재생. 네트워크/OPFS의 게임 파일 크기가 새 묶음인지 확인.
2. 전체 콘솔 로그를 `local/feedback/run2.txt`에 저장. 특히 `[web-patch] INI replacement loaded`, `Bitmap replacement loaded`, `Font ready: true`와 모든 `[mkxp-z msgbox]`, 예외, 경고를 남길 것.
3. 타이틀 → 처음부터 → 첫 대사 → 첫 조작 장면을 진행. `local/shots/phase1-title.png`, `phase1-dialogue.png`, `phase1-control.png`로 캡처. 한글 누락·일본어 누락·줄 넘침·숫자/메뉴 폭도 기록.
4. 결정/취소 실제 키를 확인. 사이트 소스상 기본 XP_CONTROLS=true이면 RetroArch A=c, B=x, X=z이고 start=alt이다. Enter/Z가 결정이라고 단정하지 말고 실제 코어 매핑과 게임 반응을 기록.
5. 게임 내 저장 후 새로고침·재생·불러오기. `Save1.rvdata` 등과 `WebSettings.ini`가 OPFS 저장 경로에 생기는지, 저장 위치/진행도/설정이 복원되는지 확인. RetroArch F2/F4 상태 저장과 게임 자체 저장을 구별할 것.
6. 새 탭/브라우저 재실행 후에도 불러오기. 전체 사이트 데이터는 지우지 말 것.
7. 코어 로그의 `Mounted game save directory` 경로를 기록. 제목을 `DBZRPG-KO-Web-v1`로 고정하여 이전 무제목 게임과 저장 디렉터리가 달라질 수 있다. 기존 저장이 필요하면 먼저 백업하고 해당 세이브만 옮겨 시험.
8. ogg와 mid를 각각 재생하는 장면/파일명·AudioContext 상태·음량·오류·실제 청취 결과를 남길 것. 시스템 음량을 임의로 바꾸지 말 것.
9. 다음 오류가 나오면 해당 스크립트 이름·줄·전체 스택·재현 입력을 `local/feedback/run2.txt`에 추가. Codex는 피드백을 받기 전 실제 플레이 성공으로 보고하지 않았다.

## 3. 루비 검증 및 MIDI/글꼴 추가 확인

- 이 환경에 ruby 명령이 없어 새 패치의 Ruby 문법/실행 검사도 아직 못 했다. 사용할 수 있는 안전한 Ruby가 있으면 `ruby -c patches/<file>.rb`를 5개 파일 모두 검사하라. 코어의 sandbox Ruby 실행 결과가 최종 기준이다. 게임 EXE/DLL은 실행하지 말 것.
- 소스 `src/audio/sharedmidistate.h:163` 이하에서 libretro는 기본 `GMGSx.sf2`를 내장 로드한다. MIDI 무음이면 FluidSynth/SF 로드 오류, AudioContext 잠금, 경로와 프로그램 변경부터 확인하라. 내장 경로가 실패한 경우에만 재배포 가능한 GM SF2를 조사하고 라이선스·용량·출처를 기록해 local에 받아줄 것. 현재는 추가 다운로드 필수 아님.
- Galmuri 공식 출처 https://github.com/quiple/galmuri 의 v2.40.4 릴리스와 제공 파일의 출처를 확인해 줄 것. 동봉 OFL과 TTF 버전/글리프 범위는 오프라인 확인했지만 인터넷 진위/릴리스 해시는 미검증이다.

## 4. git 검토/커밋 (Claude만)

- `git status --short`, `git diff --check`, `git diff`를 검토하고 `git check-ignore`로 local 전체가 제외되는지 확인.
- 변경 후보: patches/, tools/phase1_build.py, tools/phase1_verify.py, tools/test_phase1.py, tools/README-phase1.md, vendor/fonts/, docs/phase1-plan.md, PROGRESS.md, REQUESTS.md, REPORT-phase1.md.
- 게임 원본/풀어낸 스크립트/시험 묶음은 전부 local 아래다. 추가하지 말 것. 글꼴과 OFL만 vendor 아래 재배포 가능 자원이다.
- 커밋한다면 이메일 `holy226@users.noreply.github.com`, 메시지 끝 `Co-Authored-By: Codex <noreply@openai.com>`.
- push·GitHub 저장소 생성·배포·결제·계정 생성은 하지 말 것.
