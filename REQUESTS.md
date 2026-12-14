# Claude 수행 요청 — phase1 3회차 시험

2회차 결과 `local/feedback/run2.txt`를 읽고 글꼴 로드 경로를 수정했다.
기존 커밋 7c33250 이후의 수정이며 Codex는 인터넷·브라우저·git을 실행하지 않았다.

## 최신 시험 묶음 반영

- 경로: `local/runner/aeth/aetherion.mkxpz`
- 크기: **441418861** 바이트
- SHA-256: **e7389a3388c014a2bbc4119e2c22c363b2daa581140c791e9b289fb4c6e563f5**
- fontSub/default family: **Galmuri11**. `Galmuri11 Regular`는 SFNT 별칭으로, 이것을 대체 대상으로 사용하면 안 된다.
- 원래 Game.ini/rgss2a와 기존 dbzrpg-ko.mkxpz 보존 검사를 통과했다.

사이트의 `VITE_GAME_SIZE`/`VITE_GAME_HASH`를 위 값으로 바꾸거나 해당 게임 URL의 IndexedDB 레코드와 해당 OPFS 게임 파일만 무효화하라. 디스크 ZIP만 덮어쓰고 기존 441418422바이트 캐시를 읽으면 이전 오류가 반복된다. saves/states 및 전체 사이트 데이터는 지우지 말 것.

## 브라우저 시험

```powershell
python -m http.server 8790 --bind 127.0.0.1 -d local/runner/aeth
```

1. http://localhost:8790/ 에서 새 게임 파일 크기 확인 후 재생.
2. 다음 4개 `[web-patch] Font raster probe passed:` 로그가 **각각** 나오는지 확인:
   - Galmuri11
   - Arial
   - Galmuri11 Regular
   - Ume Gothic
3. 그 뒤 `Font ready: true, size=20` 및 기존 INI/Bitmap 로그, 모든 예외/경고를 `local/feedback/run3.txt`에 저장. 시작 검사는 4개 이름×7개 크기×bold/italic 조합으로 실제 draw_text를 호출한다. 실패 시 어떤 이름까지 통과했는지와 전체 스택을 기록. Font.exist? 통과만으로 성공이라고 판단하지 말 것.
4. Sprite_Timer의 Arial 32 draw_text를 지나 실제 타이틀/첫 대사/첫 조작 장면까지 진행. `local/shots/phase1-title.png`, `phase1-dialogue.png`, `phase1-control.png` 캡처. 글리프 누락·폭·메뉴 줄바꿈도 확인.
5. 결정/취소 키를 실제 게임에서 확인. 사이트 기본 소스상 XP_CONTROLS=true이면 A=c, B=x, X=z, start=alt이다. 실제 코어 매핑/반응을 기록.
6. 게임 자체 SaveN.rvdata 저장 → 새로고침 → 재생 → 불러오기, 이후 새 탭/브라우저 재실행까지 확인. WebSettings.ini 변경도 보존되는지 확인. F2/F4 RetroArch 상태 저장과 구별할 것.
7. run2에서 확인된 저장 경로는 `/nostalgist/persistent/saves/mkxp-z/mkxp-z/mkxp-z/Saves/DBZRPG-KO-Web-v1-`. 제목과 windowTitle은 유지했다. 세이브를 지우거나 임의로 옮기지 말 것.
8. ogg/mid를 각각 재생한 장면·파일명·AudioContext 상태·오류·청취 결과 기록. 시스템 음량은 임의로 바꾸지 말 것.

## 코어 쪽 장기 수정 검토 (이번 시험에 필수 아님)

`src/display/font.cpp`의 FontSet::operator-> 및 fontPresent는 sfnt_regular/sfnt_other를 인정한다. 반면 MKXPZ_RETRO getFont는 regular/other만 골라 SFNT 전용 별칭을 빈 경로로 로드할 수 있다. 비-libretro 분기처럼 `req->c_str()`를 쓰도록 코어를 고치는 것이 근본적인 일반화 방안이다. 이번에는 바이너리를 재빌드하지 않고 실제 FreeType family를 쓰는 묶음 설정으로 우회했다. 필요하면 Claude가 upstream 이슈/코어 빌드를 검토하되 자동 push/배포는 하지 말 것.

## 남아 있는 검토

- 새 Ruby 패치는 아직 WASM에서 미실행. 사용 가능한 Ruby가 있으면 `ruby -c patches/font.rb`도 확인하되 코어 실행이 최종 기준이다. 게임 EXE/DLL은 실행하지 않는다.
- `python tools/phase1_verify.py`는 13개 시험과 ZIP/원본 해시 검사를 실행한다. 새 `tools/test_phase1_font.py`는 이미 설치된 Pillow/FreeType을 사용한다. 묶음 생성 자체에는 외부 패키지가 필요 없다.
- MIDI 소스에는 기본 GMGSx.sf2 내장 경로가 있다. 무음이라면 FluidSynth/SF 로딩과 AudioContext부터 조사한다. 실제 내장 로딩 실패일 때만 재배포 가능한 GM SF2를 조사해 local에 받는다. 현재 추가 다운로드 필수 아님.
- Galmuri v2.40.4의 공식 릴리스 출처/해시 확인은 이전 요청대로 남아 있다. TTF/OFL은 수정하지 않았다.
- git 작업은 Claude만 한다. 7c33250 이후 diff/status/diff --check 및 local 제외를 확인한다. 변경 후보: patches/font.rb, tools/phase1_build.py, tools/phase1_verify.py, tools/test_phase1_font.py, tools/README-phase1.md, vendor/fonts/README.md, PROGRESS.md, REPORT-phase1.md, REQUESTS.md.
- 커밋 이메일 `holy226@users.noreply.github.com`, 메시지 끝 `Co-Authored-By: Codex <noreply@openai.com>`. 게임 자료/생성 묶음/local 로그는 추가하지 않는다. push·저장소 생성·배포·결제·계정 생성 금지.
