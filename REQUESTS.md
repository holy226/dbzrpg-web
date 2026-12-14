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
