# 레인 image-text 보고서

## 변경 내용

`patches/image_text.rb`를 새 preload로 등록했다. `DISPLAY_PROFILE`은 `noto-h2-v2` 그대로다. **통합 시 번들 이전 필요.** 신규 가져오기와 기존 번들 이전 모두 `Web/image_text.rb`를 포함하며, 이미 같은 프로필이어도 패치 누락·내용 차이를 확인한다.

게임 자료나 추출된 문자표를 배포하지 않는다. 사용자가 넣은 번들의 `$RGSS_SCRIPTS`에서 원래 `output_mozi`/`output_ed_mozi`의 `when`·좌표·한국어 주석을 읽어 문자표를 구성한다. 예를 들어 `や`는 `컨`, `ゆ`는 `트`의 이미지 칸이다. 입력 문자열을 일본어로 그대로 출력하는 방식은 사용하지 않았다. 중복 분기는 원본처럼 첫 분기를 따르고, 빈 분기·별도 탁점·엔딩의 밑줄 공백도 구분한다.

`Cache.picture`에서 같은 크기의 새 Bitmap을 만든 뒤 Noto `draw_text`로 해당 칸을 다시 그린다. 크기 생성자를 써야 Hires 표면이 생기는 점을 코어 소스에서 확인했다. 기존 blt 좌표·폭·행 간격·문자 수 계산은 유지한다. 검정 글자, 흰색/녹색/보라색 숫자, 숫자의 배경 및 외곽선, 엔딩의 흰색/주황색 효과를 처리한다. 원본 픽셀은 수정 전 Bitmap에서 읽고, 교체본을 원래 Cache 키에 보관한 뒤 원본을 해제한다.

추가로 전투·HP·숙련도가 직접 잘라 쓰는 8px 폭 숫자(y160/y168), 필드·전투·능력치 메뉴의 고정 문구 영역 28곳을 처리했다. 고정 문구의 최초 크기가 작아 원본 확대 비교를 통해 32px 행은 글꼴 크기 36, 24px 행은 32, 20px 행은 28로 조정했다. 16px 글리프는 Noto 크기 22를 사용한다.

## 사용 화면 조사

전체 위치는 [inventory.json](local/feedback/lane-image-text/inventory.json)에 있다. 활성 코드 304곳·27개 스크립트를 조사했으며, 여기에는 정의·호출·아틀라스 읽기 및 장식 이미지 읽기가 함께 포함된다. 고유 호출 수로 해석하면 안 된다.

| 경로 | 사용 화면·스크립트 |
|---|---|
| `output_mozi` — 정의 포함 19개 스크립트 | `009_Share`, 외전 오프닝 `010`, 공통 이름·HP/MP `052`, 타이틀 등 공통 명령 `054`, 아이템 `058`, 상점 `066/068/069/094`, 능력치 `099`, 전투·전투 연출 `100/101`, 작전 `102`, 멤버 교체 `103`, S콤보 `104`, 카드 `105`, 배틀 아레나 `125`, 카드 합성 레시피 `127`, 필드 보조 `140` |
| `output_ed_mozi` | `009_Share`의 정의, `012_Z_ed` 엔딩 크레디트 |
| `数字英語` 직접 blt·Sprite | 아이템/상점, 능력치, 전투 HP·레벨·대미지·숙련도, 멤버 교체, S콤보, 카드, 작전, 중력 수련·유파 수련 |
| `メニュー文字関係` | 필드 이동/메뉴/맵 및 9개 메뉴, 전투 싸우다/메뉴/도망, 능력치·멤버 교체의 항목명·필살기·소모 KI 등 |

원본 런타임에서 읽은 문자표는 `数字英語` 303칸, `文字_Z3` 128칸, `文字_特殊` 8칸, `文字_enemy` 88칸, `文字_skill` 140칸, `文字_item` 165칸, `文字_etc` 161칸, 엔딩 문자 46칸이다. 숫자의 색상 행과 별도 8px 숫자는 추가 처리한다. 해석되지 않은 칸은 원본을 보존한다.

조사 중 확인한 장식·고정 그림 경로도 구분해 남긴다. `113`의 `Z2_修行_重力_文字`, `098`의 GAME OVER 그림, `142:14585`의 직접 Bitmap 생성 END 로고는 개별 글리프 조합과 다른 장식 그림이며 이번 패치에서 다시 그리지 않았다. `文字_必殺技`는 `009`와 `124`에 옛 그림 경로가 남아 있다. 주 경로는 `output_technique_detail`이 만든 `$tec_mozi`를 쓰지만, `124`의 옛 그림 소비까지 완전히 정리한 것은 아니다. 모든 게임 그림 속 글자가 Noto로 바뀌었다는 결과는 아니다.

## 검증

- preload 중복 제거·고화질/기본 등록 및 번들 이전의 예상 실패 2개를 먼저 확인했고, 수정 후 관련 11시험이 통과했다.
- 앱 전체 `npm.cmd test`: 131개 통과. 기존 Node localStorage ExperimentalWarning은 남아 있다. [로그](local/feedback/lane-image-text/unit-final.txt)
- `npm.cmd run typecheck` 및 `npm.cmd run build` 통과. [타입 검사](local/feedback/lane-image-text/typecheck-final.txt), [빌드](local/feedback/lane-image-text/build-final.txt)
- 마무리 직전 `npm.cmd test && npm.cmd run build`를 다시 실행해 통과했다. [최종 연속 실행 로그](local/feedback/lane-image-text/test-build-final.txt)
- 실제 Ruby 3.3.10 WASM 코어에 시험 전용 `tools/image-text-probe.rb`를 주입해 한국어 주석·중복 분기·빈 분기·탁점·엔딩 공백을 검사했다. 시험 코드는 배포 패치에 넣지 않는다.
- 능력치 캡처에서 발견한 숫자 행 덮어쓰기를 수정했다. 원래 오류를 하네스에 재주입한 시험은 실제 코어의 `Image text atlas header regression`으로 실패했다(예상 종료 코드 1). 원본 문자열 분기에 없는 중복 V/B/P/O 칸도 보완한 뒤 두 품질의 헤더 검사가 통과했다. [실패 재현](local/feedback/lane-image-text/header-red/runner-log.txt)
- 독립 읽기 전용 제품 코드 리뷰에서 Critical/Important 지적 없음. 하네스 검증 오류를 정상 종료로 삼킬 수 있다는 지적 1건은 종료 코드 1을 보존하도록 수정했다. [검토 기록](local/feedback/lane-image-text/review.md)

## 실제 화면과 확대 비교

390×844 DPR3, 원본 PNG 1170×2532다. 고화질 내부 1280×960 및 기본 내부 640×480을 확인했다. 타이틀 문구, 필드의 9개 메뉴, 능력치 항목·필살기·숫자·헤더를 직접 시각 확인했다. 두 품질의 화면 배율·코어 문자표 검사·아틀라스 그리기 검사가 통과했다. [고화질 검사](local/feedback/lane-image-text/final-high/assertions.json), [기본 검사](local/feedback/lane-image-text/final-basic/assertions.json)

| 화면 | 변경 전 | 고화질 변경 후 | 기본 변경 후 | 3배 확대 비교 |
|---|---|---|---|---|
| 타이틀 | [원본](local/feedback/lane-image-text/before/title-menu.png) | [고화질](local/feedback/lane-image-text/final-high/title-menu.png) | [기본](local/feedback/lane-image-text/final-basic/title-menu.png) | [고화질 비교](local/feedback/lane-image-text/text-crops/title-menu-high-comparison.png) · [기본 비교](local/feedback/lane-image-text/text-crops/title-menu-basic-comparison.png) |
| 필드 메뉴 | [원본](local/feedback/lane-image-text/baseline-seeded/menu.png) | [고화질](local/feedback/lane-image-text/final-high/menu.png) | [기본](local/feedback/lane-image-text/final-basic/menu.png) | [고화질 비교](local/feedback/lane-image-text/text-crops/menu-high-comparison.png) · [기본 비교](local/feedback/lane-image-text/text-crops/menu-basic-comparison.png) |
| 능력치 | [원본](local/feedback/lane-image-text/baseline-seeded/status.png) | [고화질](local/feedback/lane-image-text/final-high/status.png) | [기본](local/feedback/lane-image-text/final-basic/status.png) | [고화질 비교](local/feedback/lane-image-text/text-crops/status-high-comparison.png) · [기본 비교](local/feedback/lane-image-text/text-crops/status-basic-comparison.png) |

`tools/crop-lane-image-text.py`가 실제 PNG의 같은 게임 좌표를 자른 뒤 최근접 보간으로 3배 확대했다. 글자 보정은 하지 않았다. 원본 좌표·SHA256·이름을 바로잡기 전 캡처 경로는 [크롭 기록](local/feedback/lane-image-text/text-crops/manifest.json)에 있다. 타이틀은 세이브 유무 때문에 커서가 서로 다른 행에 있으며, 고화질 타이틀 파일은 실제 타이틀이 찍힌 `load-menu.png`와 바이트가 같은지 검사했다.

마지막 산출물 검사에서 두 모드의 3화면·DPR·원본 PNG 크기, 헤더 probe, 비교 6개의 원본 SHA256을 다시 확인했다. [최종 검증](local/feedback/lane-image-text/final-verification.json)

기본 모드의 최종 자동 시나리오는 종료 코드 0이다. 고화질에서는 최초 시간 기반 시나리오가 인트로/줄거리 전환을 잘못 짚어 검증 오류를 기록했고 종료 코드 1을 유지했다. 같은 최종 코어에서 화면을 바로잡아 다시 촬영·검사한 `assertions.json`은 통과다. 이 실패를 정상 종료로 바꾸지 않았다. 이후 기본 모드에는 코어의 실제 아틀라스 준비 로그를 기다리는 시나리오를 사용했다.

재실행은 음소거된 CDP Chrome과 8811 서버를 준비한 뒤 저장소 루트에서 다음처럼 한다. 기본 대신 `high`를 쓰면 고화질이다. 기본 경로 외 자료를 쓸 때는 `IMAGE_TEXT_BUNDLE`, `IMAGE_TEXT_SAVE_ZIP`을 지정한다.

```powershell
$env:HARNESS_CDP_URL='http://127.0.0.1:9222'
$env:IMAGE_TEXT_SEED='1'
$env:IMAGE_TEXT_PROBE='1'
node tools/test-lane-image-text.mjs final-basic --steps=tools/steps-lane-image-text.json
python tools/crop-lane-image-text.py
```

## 실행 환경과 제한

공유 음소거 Chrome CDP에 새 context를 만들고 `http://127.0.0.1:8811/dbzrpg/`에서 계측했다. 문서·워커 격리 헤더를 하네스에서 제공하고 서비스워커를 차단했으므로, 이번 화면 증거를 오프라인 재실행 성공 근거로 쓰지 않는다. 실제 iPhone Safari 검증은 수행하지 않았다.

기존 `phase2-final/saves.zip`의 복사본만 새 context에 넣어 같은 필드와 능력치 화면을 재현했다. 원본 번들·세이브·외부 작업 폴더는 수정하지 않았다. 초기 전환 중 검정 화면과 작은 글자 시도도 증거 폴더에 남아 있으며, 최종 비교에는 지정한 최종 파일만 사용한다.

엔딩·전투·상점·수련 등 게임 전체 화면을 끝까지 순회한 것은 아니다. 이 화면들은 원본 사용처와 공통 문자표 경로를 조사했으며, 실제 전후 화면 검증은 위 세 화면에 한정한다. 고정 장식 그림과 옛 필살기 그림 소비 경로의 미변환 범위는 앞에 적었다.

게임 자료·실행 증거는 `local/`에만 보관했다. Game.exe/DLL 실행, npm install, push, 배포, 계정 생성, 결제는 하지 않았다. 통합 및 다음 단계는 지휘자 검토 후 진행한다.

최종 범위 검사에서 Git 추적 `local/` 파일 0개, 배포 폴더의 게임 자료 0개, `git diff --check` 통과를 확인했다. 시험 전용 Ruby probe 문자열은 배포 JS에 없었다. 시험 탭은 모두 닫았고 공유 Chrome의 다른 탭은 보존했다. [범위 검사](local/feedback/lane-image-text/scope-audit.json), [context 정리](local/feedback/lane-image-text/context-cleanup.json)

이 레인이 띄운 8811 시험 서버도 종료했다.

`git add`는 공용 worktree 메타데이터의 `index.lock` 생성 권한 거부로 실패했다. 따라서 스테이징·커밋 없이 변경을 인계한다. 지휘자가 검토 후 커밋해야 한다.
