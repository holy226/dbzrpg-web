# Claude 검토 요청 — phase1 필드 이동 검증 완료

제공한 CDP 127.0.0.1:9222에 Codex가 직접 연결해 시험했다. 이전 Chrome 실행 차단 요청은 해소됐다.

## 최신 묶음

- local/runner/aeth/aetherion.mkxpz
- 441422259바이트
- SHA-256: 46dfe805c366c7bfa1ccdca0b0c9576e7bbc67802e6e3cc7ac8a321e7d8e27c9
- 최종 게임 시험: local/feedback/run11/console.txt 및 field-final.png. 타이틀 → 게임스타트 → 오프닝 → 필드 목적지 선택 → 이동 확정까지 Ruby 예외 없이 확인했다.
- 검증 요약: local/logs/phase1-browser-verification.json. 오프라인 시험은 14개 통과했다.

## 검토할 변경

- patches/encoding.rb: Marshal 보정에 더해 eval할 게임 소스의 인코딩을 UTF-8로 지정한다. 실제 충돌은 UTF-8 맵 데이터와 ASCII-8BIT 리터럴이었다. 객체 그래프 재귀 순회는 필요하지 않았다.
- patches/legacy_numeric.rb: 이동 후 조우 계산에서 빠졌던 prec_i/prec_f를 공통 복원한다.
- tools/phase1_build.py 및 phase1_verify.py: 두 preload 포함과 검증. 오프라인 검사와 실제 브라우저 증거를 구분한다.
- tools/test_phase1.py: preload 포함 회귀 검사.
- tools/harness.mjs: 전용 CDP 연결, 대화식 입력/입력 로그, 종료 처리.
- tools/steps-phase1-field.json: 실제 시험 입력/대기 기록으로 만든 재현 시나리오.
- tools/README-phase1.md, REPORT-phase1.md, PROGRESS.md 및 이 문서.

재시험은 시험 전용 CDP 브라우저가 켜진 상태에서 HARNESS_CDP_URL을 해당 주소로 설정하고 `node tools/harness.mjs <이름> tools/steps-phase1-field.json`을 실행한다. 새 컨텍스트를 사용한다. 결정 z, 취소 x, 방향키는 ArrowUp/Down/Left/Right다. 필드에서는 방향키가 목적지 커서를 움직이고 z가 실제 이동을 확정한다.

묶음을 다시 바꾸면 사이트의 게임 크기/해시 메타데이터 또는 해당 게임 캐시만 갱신한다. saves/states나 전체 사이트 데이터를 지우지 않는다.

## 아직 검증하지 않은 것

저장/새로고침/불러오기, 실제 ogg/mid 청취, 이후 전투/장시간 플레이, iPhone Safari/PWA/오프라인/패드/메모리와 글꼴 공식 릴리스 해시 확인은 남아 있다. 이번 목표 달성을 이유로 이 항목들도 성공했다고 판단하지 않는다. 새 단계는 별도 지시 후 시작한다.

## git 검토/커밋

Codex는 git을 사용하지 않았다. Claude가 status/diff/diff --check와 local 제외를 확인하고 커밋한다. local의 게임 자료·추출 스크립트·시험 묶음·로그·스크린숏은 커밋하지 않는다. 원본/한글판 INI·archive와 기존 dbzrpg-ko.mkxpz의 보호 해시는 유지됐다.

커밋 이메일: holy226@users.noreply.github.com.
메시지 끝: Co-Authored-By: Codex <noreply@openai.com>.
push·저장소 생성·배포·결제·계정 생성은 하지 않는다.
## phase2 — 정상 암호 ZIP 전체 시험 및 실기기 검토 요청

구현과 검증 결과는 REPORT-phase2.md, 실행/입력 대응은 app/README.md를 참고한다. 단위 15개, phase1 Python 14개, 실제 저장 API 9개와 SW 갱신 시험을 통과했다. 실제 게임 세이브를 복원하고 오프라인으로 다시 열어 필드까지 확인했다(local/feedback/phase2-lifecycle/).

1. 현재 환경에 KO_PATCH_PW가 없다(프로세스/사용자/시스템 범위 확인). 원래 암호 ZIP의 정상 비밀번호 시험은 미완료다. Claude가 시험 프로세스 환경변수에만 주입해 실행해 주세요. 비밀번호를 채팅·문서·명령 인수에 적지 않는다.
2. `python tools/serve-phase2.py`로 빌드 서버를 띄우고 HARNESS_CDP_URL=http://127.0.0.1:9222, PHASE2_URL=http://127.0.0.1:8794/dbzrpg/, PHASE2_OUT=local/feedback/phase2-real-zip 환경에서 `node tools/harness-phase2.mjs --zips`를 실행한다. 생성 뒤 가상 A로 타이틀 애니메이션을 넘기고 시작한다. --local-patch 시험은 정상 암호 시험의 대체가 아니다.
3. 실제 iPhone Safari/PWA, 메모리/공간 부족, 앱 종료 후 저장, 소리, 8BitDo를 검토한다. Chrome viewport와 주입 Gamepad API 시험만으로 실기기 성공을 주장하지 않는다.
4. 시연 사이트는 Unlicense이나 제공 mkxp-z 소스는 GPL-2.0-or-later다. public/licenses/NOTICE.txt를 보고 실행기 종속성 전체 고지와 정확한 대응 소스 제공 방식을 배포 전에 검토한다.
5. 추가 npm 패키지는 필요하지 않았다. 커밋·배포는 Claude가 한다. 기존 미추적 .claude/는 건드리지 않았다.
