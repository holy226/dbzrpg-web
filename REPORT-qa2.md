# QA2 — 카드·유파 한자를 Noto로 다시 그리기

작성일: 2026-12-16. 현재 작업 폴더와 포트 8823에서 수행했다. 커밋은 지휘자에게 맡긴다.

## 구현

새 `patches/kanji_text.rb`가 `Cache.picture('カード関係')`의 원본에 표식만 붙이고, 정확한 `(32*i,64,32,32)` 영역의 `Bitmap#blt`에서 목적지에 Noto Sans KR을 직접 그린다. 원본 시트·Cache Bitmap·native hires 표면을 교체하거나 복제하지 않는다. 게임 그림을 배포물에 추가하지 않았다.

필드의 `139_Field_Main.rb#cardupdate`와 `#cardslide`, 상태 화면의 `099_Scene_Db_Status.rb`가 같은 영역을 사용한다. Noto 36px, 굵게·기울임·그림자 끔, 검정색으로 그린다. Noto 행간을 보정하는 그리기 Rect는 `(x,y-4,32,40)`이며, 실제 픽셀이 원래 32×32 칸을 벗어나지 않는지 24자 각각 검사했다. 목적지 Font는 `font.dup`으로 보관하고 `ensure`에서 복원한다.

현재 WASM draw_text가 글자 알파를 무시하는 것을 실제 시험에서 확인했다(96 요청 → 255). 로컬 코어 소스의 drawTextInner와 최종 stretchBlt(...,255) 경로도 대조했다. **불투명 한자만 Noto로 그리며, opacity < 255는 원래 blt로 보내 반투명·숨김 연출을 보존한다.** 다른 시트·부분 영역도 원래 blt로 보낸다. stretch_blt와 직접 Sprite bitmap/src_rect 경로는 원본 해상도를 유지한다.

앱 `webPatches`와 Python 빌더 preload에 새 파일을 등록했다. 기존 번들의 누락·본문 차이는 기존 자동 이전 경로가 감지한다. **번들 이전 필요. DISPLAY_PROFILE은 `noto-h2-v3`로 유지했다.** 작업 목록의 프로필 증가 항목과 상충하므로, 통합 때 지휘자가 올리도록 한 공통 환경 지침을 따랐다.

## 원본 한자 목록과 색

시트: `Graphics/Pictures/カード関係.png`. 영역: `(32*i,64,32,32)`.

| 인덱스 i | 문자 |
|---|---|
| 0–5 | 火 · 亀 · 神 · 界 · 魔 · 惑 |
| 7–10 | 悟 · 超 · 造 · 北 |
| 11–15 | 術 · 怒 · 無 · 闘 · 龍 |
| 16–20 | 気 · 助 · 防 · 仙 · 力 |
| 21–24 | 封 · 命 · 攻 · 食 |

원본 24칸의 불투명 픽셀은 모두 RGBA `(0,0,0,255)`, 배경은 투명이며 흰 외곽선은 없다. 카드의 살구색 바탕과 테두리는 별도 복사 영역이다. 인덱스 6의 주황 아이콘과 25의 ZⅡ 그림은 제외했다. 정확한 좌표·색은 `local/feedback/qa2/inventory.json`, 원본 대조는 `inventory.png`에 기록했다. 배포 Noto 서브셋 cmap에 24자가 모두 있어 폰트 재빌드는 하지 않았다.

## 실제 실행과 증거

`--mute-audio`가 있는 공유 Chrome CDP에 독립 context를 만들었다. 같은 실행에서 제품 패치의 선택 조건만 계측으로 껐다 켜서 전후를 촬영했다. 메모리의 카드 종류만 고정하고, 각 지도 시작 전 세이브 복사본을 다시 읽었다. 계측은 로컬 시험 번들에만 넣었다.

증거 폴더는 `local/feedback/qa2/`다.

- 필드 전후: `before-field.png`, `after-field.png`, 확대 비교 `compare-field.png`.
- 상태 전후: `before-status.png`, `after-status.png`, 확대 비교 `compare-status.png`.
- GC 뒤 필드: `after-gc-field.png`. 캔버스 내부는 1280×960이다. PNG는 CSS 표시 크기로 캡처했으며, 크롭은 동일 좌표를 최근접 확대했다.
- 실제 WASM에서 24자 각각의 표시 픽셀, 32×32 경계, Font 복원, opacity 0 무표시, opacity 96 보존을 검사했다. 대상 외 영역·다른 Bitmap·disposed source 제외도 검사했다.
- 각 글자마다 목적지 dispose → Cache.clear → GC.start → 시트 재읽기를 반복해 **24회 완료**했다. 이후 실제 필드를 다시 만들고 캡처했다. 완료 로그에 Ruby 예외와 `memory access out of bounds`는 없었다.
- `result.json`에서 Save1.rvdata·WebSettings.ini SHA256이 실행 전후 동일하다. 원본 번들·세이브 ZIP 해시 보존은 `fixture.json`에 기록했다.
- `node tools/verify-qa2.mjs`가 완료·오류·5장 캡처·세이브·24회 로그·원본 색·폰트 문자를 대조해 통과했다. 결과는 `assertions.json`, 실행 로그는 `console.txt`, `diagnostic.txt`다.

재현: 앱 build → `python tools/qa2-prepare.py` → PORT=8823으로 `python tools/serve-phase2.py` → `node tools/qa2-harness.mjs` → `node tools/verify-qa2.mjs` → `python tools/qa2-crop.py`. 원본 위치는 작업서 그대로 사용하며 npm install은 하지 않는다.

## 중간 실패와 수정

1. 첫 실행은 Chrome 저장 공간 한도로 자동 이전이 보류되어 새 패치 없는 옛 번들이 실행됐다. `failed-migration/`. 최종 화면은 현재 설정·폰트·패치를 미리 넣은 로컬 복사본을 사용했다. **실제 대용량 번들의 자동 이전 성공은 이번 결과로 주장하지 않는다.** 누락·구버전 교체 경로는 앱 단위시험으로 확인했다.
2. 시험의 전체 dispose 뒤 지도 인터프리터가 이전 Field_Main 창을 재사용해 실패했다. 각 지도 시작 전 세이브를 다시 읽도록 수정했다. `failed-scene-reset/`.
3. Font 참조만 보관하면 native font=가 같은 객체를 덮어써 복원에 실패했다. 실제 실패 뒤 `font.dup`으로 수정했다. `failed-font-restore/`. 이어진 구 빌드 재실행은 `failed-stale-build/`에 보존했다.
4. 알파 96이 255로 그려지는 코어 동작을 확인하고 반투명은 원본 blt로 보존했다. `failed-opacity/`. 최종 24회 모두 알파 96을 확인했다.
5. get_pixel 진단으로 초기 회차 로그가 버퍼에서 사라져 최초 판정기가 실패했다. 결과를 검사 종료 시 모아 출력하도록 계측을 수정한 뒤 다시 실행했다. 24회 로그 조건을 완화하지 않았다.

## 자동 검증과 인계

- 앱 **20파일 153시험 통과**: `unit-final.txt`. 새 preload 시험의 실패를 확인한 뒤 구현했다. 패치 누락·구버전 복원·중복 등록 방지도 검사한다.
- 타입 검사·빌드 종료 코드 0: `typecheck-final.txt`, `build-final.txt`.
- Python **24시험 통과**: `python-final.txt`.
- 독립 코드 검토가 지적한 하네스 dispose 재사용과 실제 글리프 경계 검증을 반영했다. 검토 후 실제 시험에서 발견한 Font 복원과 반투명 문제도 수정해 재검사했다.
- 자산 범위·diff 검사·시험 페이지 정리는 `scope-audit.json`에 기록했다. 게임 자료는 local 아래에만 있고 Git 추적·배포물에 포함하지 않았다.

iPhone Safari/PWA 오프라인·장시간 플레이·메모리 압박·Bluetooth 게임패드는 미검증이다. 자기 시험 context와 포트 8823 서버는 종료했다. 게임 EXE/DLL 실행, push, 배포, 계정 생성·결제는 하지 않았다. 변경을 미커밋으로 인계하고 다음 단계는 진행하지 않는다.
