# 통합 2 보고서

2026-12-15, `integrate2`, 포트 8820. 커밋·merge·push·배포는 하지 않았다.

## 변경

- 두 레인의 diff를 읽고 새 Ruby 패치·도구·시험·보고서·작업 명세를 이식했다. 기존 등록 코드를 덮어쓰지 않았다.
- `webPatches(...)`에 `text_shadow → data_cache → performance → screen_layout → image_text`를 등록했다. 신규 번들 생성과 기존 번들 이전은 같은 목록을 사용한다. 화면 패치는 기존 성능 래퍼를 이어 호출하며 `Scene_Item.start`를 보정한다. 이미지 패치는 `Cache.picture`와 게임의 문자표를 사용하므로 같은 창 메서드를 덮어쓰지 않는다.
- 통합 개별 요구에 따라 `DISPLAY_PROFILE`을 `noto-h2-v2`에서 `noto-h2-v3`으로 올렸다. Python 빌더와 시험의 프로필·preload 목록도 일치시켰다.
- 등록 순서·중복 제거·재적용 안정성, 신규 번들의 실제 패치 본문, 같은 프로필의 패치 내용 변경·누락 시 재이전 시험을 추가·갱신했다.
- `make-integrate2-fixture.py`는 옛 번들의 설정을 미리 고치지 않고 화면 순회 계측만 추가한다. `verify-integrate2.mjs`는 실제 이전 설정·설치 로그·필수 캡처·아이템 창 경계·세이브 보존을 검사한다.

## 검증

아래 증거 경로의 기준은 `local/feedback/integrate2/`다.

| 실행 | 결과 | 증거 |
|---|---|---|
| `cd app; npm test` | 19개 파일, 147개 시험 통과 | `unit.txt` |
| `cd app; npm run build` | 성공 | `build.txt` |
| `cd app; npm run typecheck` | 성공 | `typecheck.txt` |
| `python -m pytest -q tools/test_phase1.py tools/test_phase1_font.py` | 15개 통과, subtest 20개 통과 | `python-tests.txt` |
| `node --test --test-isolation=none tools/screen-audit-analyze.test.mjs` | 6개 통과 | `analyzer-tests.txt` |
| `node tools/verify-integrate2.mjs` | 통과 | `verification.txt`, `assertions.json` |
| Git·배포물 범위 검사 | local 추적 0, 배포 게임 자료 0, diff 검사 통과 | `scope-audit.json` |

등록 기대값을 먼저 갱신한 시험은 구현 전 실패했고 구현 후 통과했다(`unit-red.txt`). Python은 pytest 캐시 쓰기 거부 경고 1건이 있었지만 시험은 통과했다. Node 기본 시험 격리는 프로세스 생성 EPERM으로 실패해 격리 없이 다시 실행했다. 별도 읽기 전용 코드 검토에서 통합으로 생긴 중요 결함은 발견되지 않았다.

## 실제 게임

공유 Chrome 158의 `--mute-audio`를 확인하고 새 context의 오디오도 무음으로 라우팅했다. 원본 번들 `D:/격신프리저2/rpg-web/local/runner/aeth/aetherion.mkxpz`를 읽어 앱의 실제 자동 이전을 실행했다. OPFS 번들의 설정에서 `noto-h2-v3`, Hires 2배, Noto 별칭, 다섯 패치의 순서를 읽어 기록했다(`new-game/migration.json`).

- `new-game/title-menu.png`: Noto로 다시 그린 게임스타트·컨티뉴·옵션·게임종료 표시를 눈으로 확인했다. 로고·배경 그림 전체를 Noto로 바꾸는 기능은 아니다.
- `new-game/new-game-dialogue.png`: 실제 새 게임을 진행해 한국어 도입 대사 두 줄을 캡처했다. 모바일 뷰포트 390×844, DPR 3, 내부 캔버스 1280×960이다.
- `new-game/runner-log.txt`: 문자표 매핑, 한글·중복·빈 분기·탁점·엔딩 검사, HP/KI/LV/NO 헤더 검사, 아이템 레이아웃 설치 로그가 있다.
- Save1 복사본을 실제 코어에서 읽고 계측으로 **29개 화면**을 순회·캡처했다. 페이지 오류·장면 오류 없이 완료했다(`screen-audit/result.json`). 대표 캡처 `02-menu.png`, `03-status.png`, `05-item.png`를 눈으로 확인했다.
- 아이템 설명 둘째 줄과 셋째 열 수량이 보인다. 실제 내용 비트맵은 설명창 608×80, 목록창 608×336이며 경계 초과 후보 0건이다. 둘째 줄·오른쪽 수량 기록의 존재도 검사했다.
- 원본 번들·세이브 ZIP 해시 보존과 계측 복사본 CRC를 `fixture.json`에 기록했다. 순회 전후 Save1 및 WebSettings의 SHA256이 동일하다. 저장 동작은 실행하지 않았다.

## 제한·실패

순회는 세이브를 읽은 뒤 시험용 메모리 상태로 장면 생성자를 호출한다. 모든 화면을 일반 조작으로 열거나 전투를 끝까지 진행한 증거는 아니다. `02-menu`는 기본 `Scene_Menu`이며 전용 지도 메뉴 전체 검증을 뜻하지 않는다. 기본 메뉴 표본에는 읽기 어려운 명령·상태 글자가 남아 있다. 모든 메뉴가 정상이라고 판정하지 않는다.

화면 분석 도구는 이미지 패치가 글자 아틀라스에 그리는 중간 명령도 수집한다. `screen-audit/summary.json`의 전체 경고 수는 실제 화면 결함 수가 아니다. 아이템 자동 판정은 실제 창 내용 크기를 확인하고 그 비트맵에 한정했다. 전체 화면의 잘림·겹침 0건을 주장하지 않는다.

추가 정상 조작 경로의 세이브 불러오기→전용 메뉴·상태 재현은 공유 CDP 연결이 두 번 시간 초과됐다(`saved-game-harness.txt`). 보충 실행 성공을 주장하지 않는다. 필수 메뉴·상태·아이템 캡처와 세이브 보존은 완료된 계측 순회 결과를 사용한다.

실제 iPhone Safari/PWA·오프라인 재실행·모든 후반 데이터는 이번 검증 범위 밖이다. 가져온 레인 보고서는 과거 결과이며 그 안의 증거 경로는 원래 레인 작업 폴더 기준이다.

게임 자료와 캡처는 `local/`에만 두었다. Windows 게임 실행 파일·DLL 실행, 외부 폴더 수정, npm install은 하지 않았다. 변경은 지휘자 검토·커밋을 위해 미커밋 상태로 남긴다. 다음 단계는 진행하지 않는다.
