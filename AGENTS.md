# 드래곤볼Z RPG 아이폰판 — 작업 규칙 (Codex용)

## 목표
일본 팬게임 「ドラゴンボールZ RPG Ver1.072」(RPG 쯔꾸르 VX, RGSS2)를 **아이폰 Safari에서 홈 화면 앱(PWA)으로 오프라인 플레이**할 수 있게 만든다.
조작은 화면 가상 패드와 블루투스 게임패드(8BitDo)를 둘 다 지원한다. 원본 게임 파일은 사용자가 기기에 한 번 넣는다.

## 절대 규칙
1. **게임 자료(원본 zip, Data, Graphics, Audio, rgss2a, 거기서 꺼낸 모든 파일)는 저장소에 커밋하지 않고, 배포물에도 넣지 않는다.** 모두 `local/` 아래에 두고 `.gitignore`로 막는다. 커밋 전에 `git status`로 확인한다.
2. `Game.exe` 등 게임의 윈도 실행 파일과 DLL은 실행하지 않는다.
3. `git push`, GitHub 저장소 생성, 배포, 유료 결제, 계정 생성은 하지 않는다. 필요하면 보고서에 적고 멈춘다.
4. 이 폴더(`D:\격신프리저2\rpg-web`) 밖의 파일은 읽기만 한다. 고치지 않는다.
5. 짐작으로 "된다"고 쓰지 않는다. 실제로 실행해 화면(스크린숏)이나 로그로 확인한 것만 "확인함"이라고 쓴다.
6. 보고서와 주석은 한국어로 쓴다. 코드·명령·경로·커밋 메시지는 영어로 써도 된다.
7. 커밋 이메일은 `holy226@users.noreply.github.com`이다(이미 설정됨). 커밋 메시지 끝에 `Co-Authored-By: Codex <noreply@openai.com>`을 붙인다.

## 자료 위치
- 원본: `D:\격신프리저2\DragonBallZ_RPG_Ver1.072.zip` (약 400MB, 안쪽 폴더 `DragonBallZ_RPG_Ver1.072/`)
  - 파일 이름은 UTF-8 플래그가 없는 것이 섞여 있을 수 있으니 일본어 이름이 깨지지 않게 푼다.
- 이미 분석된 사실(참고):
  - `Game.rgss2a`(RGSSAD v1, 키 0xDEADCAFE)에 Data/·Graphics 일부가 들어 있다. 4589개 파일.
  - 스크립트 174개, 약 19만 줄. `Win32API` 사용처: `146_EasyConv`(kernel32 MultiByteToWideChar 등), `147_Ini_File`(Get/WritePrivateProfileString), `150_Hn_Rg_Bitmap`(hn_rg_bitmap.dll: blur, change_tone, blend_blt, get_pixel 등), `169_HnDebugWindow`(hn_dwin.dll). 브라우저에서는 이것들을 루비 스크립트 패치로 대체해야 할 수 있다.
  - 글꼴: `Fonts/umeplus-gothic.ttf`, 화면 640×480, 음악 ogg·mid.

## 진행 기록
- `PROGRESS.md`에 단계마다 한 일, 확인한 것(증거 파일 경로), 막힌 것을 적는다.
- 단계가 끝나면 `REPORT-<단계>.md`를 쓰고 멈춘다. 다음 단계는 지휘자(Claude)가 검토한 뒤 지시한다.

- 시험용 크롬은 반드시 소리를 끈다(`--mute-audio`, Playwright 기본 인자 유지). 사용자가 시끄럽다고 함.
