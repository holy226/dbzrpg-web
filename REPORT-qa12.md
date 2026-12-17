# QA12 — 전투 메시지·줄거리 글자 확대

## 변경

- 새 `patches/message_layout.rb`를 preload 마지막에 등록했다. `DISPLAY_PROFILE`은 `noto-h2-v3` 그대로다. **번들 이전 필요**. 기존 이전 로직은 새 패치 누락·본문 변경을 감지한다.
- 전투 메시지는 표시 대상 contents에만 마커를 붙여, 16px 문자표 복사 대신 Noto Sans KR 32로 문자열 전체를 조판한다. 조사 처리와 일반 공백 폭을 적용하고 실제 측정 폭이 넘치는 줄만 글꼴 크기를 줄인다.
- 전투 창 높이를 130px로 늘렸다. y=348이므로 하단은 478px이고, 세 줄의 32px 간격을 확보한다. 기술 도움말·기술 연출·카드 등 다른 contents는 원래 복사 경로를 사용한다.
- 줄거리는 문자표 경로가 아니라 `Window_Message`의 개별 문자 출력이었다. 줄 단위 조판으로 바꾸고 원문 개행·빈 줄·페이지 대기를 보존했다. 기본 창은 3행, 짧은 창 옵션은 2행 뒤에 넘긴다. 다른 장면의 대사는 원래 출력 메서드를 사용한다.

## 실행으로 확인한 것

- 무음 CDP Chrome의 새 context에서 실제 mkxp-z WASM 코어를 실행했다. 모든 캡처는 1280×960이다. `--mute-audio` 인자를 검사했고 시험 context를 닫았다.
- 메시지 잉크 높이는 같은 짧은 문장에서 28px → 41px, 약 **1.46배**였다. 지정 경험치 문장은 측정 폭 375px로 가용 432px 안에 들어가므로 크기 32를 유지했다. 초장문 시험은 크기 21로 축소됐고 세 번째 줄의 잉크도 내용 영역 안에 있었다.
- `펌프킨을 무찔렀다`, S경험치 12345·레벨 30·스킬 습득의 3행, 더 긴 경험치 문장의 전후 캡처를 확인했다. 줄거리 두 페이지에서 큰 글자·자연스러운 공백·하단 ▼와의 간격을 확인했다.
- 코어 자동 시험은 조사·공백, 글자 높이, 짧은 줄 크기 보존, 글꼴 복원, 지정 긴 줄 폭, 원래 크기의 세 번째 줄, 넘치는 줄 축소, 짧은 줄거리 창 2행, 페이지 대기·다음 페이지를 검사한다.
- 상태·카드·실제 연출 화면은 전후 전체 화면 픽셀 차이가 각각 0이었다. 원래 스킬 데이터의 물음표 표기는 전후 동일하다. 별도로 알려진 한글 시험문구 `순간이동`을 실제 `output_runskill`의 흰색 재착색·복사 경로에 넣었고, 이 화면도 전후 픽셀 차이 0이었다.
- 마지막 앱 검증: `npm.cmd test` 27파일 193시험 통과, `npx.cmd tsc --noEmit -p .` 통과, `npm.cmd run build` 통과. Node의 기존 localStorage 실험 경고는 출력됐다.

## 증거와 재현

- `local/feedback/qa12/before/` 및 `after/`: 메시지 3장, 줄거리 2장, 상태·카드·실제 연출, `result.json`, `console.txt`, `diagnostic.txt`.
- `local/feedback/qa12/npm-test.txt`, `typecheck.txt`, `build.txt`.
- `local/feedback/qa12/fixture/source-hashes.json`: 입력 번들·세이브 원본의 실행 전후 SHA-256 보존 검사. 사용자 원본에 쓰지 않는다.
- 재현: 포트 8832에서 `tools/serve-phase2.py`를 실행한 뒤, `QA12_MODE=before` 또는 `after`를 설정하여 `python tools/qa12-prepare.py`, `node tools/qa12-harness.mjs`를 순서대로 실행한다. 마지막에 `python tools/qa12-compare.py`를 실행한다.

## 한계와 중간 실패

- 아이폰 실기기 Safari 검증은 수행하지 않았다. 위 결과는 공유 무음 Chrome의 실제 게임 코어 시험이다.
- 첫 계측은 연출을 중단한 상태에서 다음 비교를 이어가다가 게임 전역 상태 때문에 실패했다. 전후를 독립 context·새 세이브 로드로 분리해 해결했다. PowerShell 파이프로 작성한 시험 문장의 인코딩 오류도 UTF-8 패치로 고쳐 재촬영했다. 최종 증거는 `before/`, `after/` 하위 결과이며 루트의 초기 실패 캡처는 최종 결과로 사용하지 않는다.
- 게임 자료는 모두 무시되는 `local/`에만 있고 추적된 `local/` 파일은 0이다. Game.exe·DLL 실행, push·배포·계정 생성·결제는 하지 않았다.

## 최종 비교

- `local/feedback/qa12/comparison.json` 및 `compare-msg1.png`, `compare-msg2.png`, `compare-msg3.png`, `compare-story1.png`, `compare-story2.png` 생성 완료. 비교 그림의 왼쪽은 이전, 오른쪽은 이후다.
- 캡처의 검은 잉크 임계값 기준 첫 줄 높이는 전투 메시지 27→41px(1.52배), 줄거리 25→41px(1.64배)였다. 위 코어 수치는 투명 비트맵의 알파 기준이므로 경계 기준이 다르다.
- 최종 이후 실행은 캡처 10장, 코어 자동 시험 12개 통과, 오류 0, 세이브·설정 SHA-256 보존, 정상 완료를 `after/result.json`에서 확인했다.

## 커밋 시도

`git add`와 `git commit`을 실제 시도했지만 모두 종료 코드 128로 실패했다. 공통 Git 메타데이터 `D:/격신프리저2/rpg-web/.git/worktrees/rpg-web-int2/index.lock` 생성이 `Permission denied`로 거부됐다. 커밋은 생성하지 못했으며 지휘자 커밋이 필요하다. 요청된 이메일 설정과 `Co-Authored-By: Codex <noreply@openai.com>`을 사용했다. 로그는 `local/feedback/qa12/git-add.txt`, `git-commit.txt`에 있다.
