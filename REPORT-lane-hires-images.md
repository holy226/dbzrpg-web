# 레인 10 — 카드·유파 한자 고해상도화

비교 사진을 제품 코드보다 먼저 만들었고, 브라우저 생성·가져오기·기존 번들 이전 경로를 구현했다. **최종 게임 화면 재촬영과 장기 안정성 확인은 미완료**다. 초기 연결 방식의 실제 필드 캡처는 있으나, 최종 방식으로 수정한 뒤 공유 Chrome CDP가 전역 시간초과하고 전용 Chrome도 `spawn EPERM`으로 차단됐다. 다음 단계로 진행하지 않는다.

## 비교 사진

- [카드 5장: 최근접 / Scale2x](local/feedback/lane-hires-images/compare-cards.png)
- [한자 5개: 최근접 / Scale2x / 폰트 재작성](local/feedback/lane-hires-images/compare-kanji.png)
- [원본 좌표](local/feedback/lane-hires-images/comparison.json), 재현: `python tools/compare-hires-images.py`.

카드는 부르마·무천도사·신·미스터 포포·신룡, 한자는 火·亀·神·界·魔다. 한국어 패치 RGSSAD의 시트가 기준이다. 폰트 비교는 로컬 Windows MS YaHei로 그렸으며 이미지에 표시했다. 폰트 파일은 복사·배포하지 않았다. 원작 서체·색·배치를 유지하는 Scale2x를 선택했다. AI 확대와 모델 설치는 하지 않았다.

## 대상과 구현

`139_Field_Main.rb`의 `cardupdate`는 `カード関係`에서 프레임·공격·방어·유파를 조합한다. 유파 영역은 `(32*i,64,32,32)`다. `105_Scene_Db_Card.rb`의 카드 설명과 `004_Icon.rb`의 `put_icon`은 `顔カード`의 64×64 영역을 사용한다. 복사본 그림은 생성 대상에서 제외했다.

| Hires/Graphics/Pictures/ 아래 파일 | 원본 | 생성 PNG | 실측 바이트 |
|---|---:|---:|---:|
| カード関係.png | 1600×464 | 3200×928 | 181,489 |
| 顔カード.png | 256×14080 | 512×28160 | 2,018,675 |
| ZD_顔カード.png | 64×1920 | 128×3840 | 67,353 |
| カードミニゲーム素材1.png | 96×512 | 192×1024 | 22,573 |

실제 Chrome에서 네 PNG의 디코딩·크기·ZIP CRC를 확인했다. 초기 생성 번들은 442,263,169바이트였다. 최종 패치 문자열 변경 뒤의 번들 크기는 별도로 측정하지 않았다.

- `hires-images.ts`: 정수 2배 Scale2x, OffscreenCanvas PNG 출력, 시트별 순차 처리. 코어 PhysFS 마운트 순서와 같이 한국어 `Game.rgss2a`를 먼저 찾고, 없을 때 외부 Graphics를 쓴다.
- `archive.ts`: 작은 RGSSAD 헤더 읽기를 64KiB로 묶는다. 전체 본문을 메모리에 올리지 않는다. 일본어 경로·잘린 본문·읽기 횟수 시험을 통과했다.
- `bundle.ts`, `display-migration.ts`: 새 원본/패치 ZIP, 웹용 번들 가져오기, 기존 번들 자동 이전에 같은 생성기를 연결했다. 성공 뒤 active를 전환하는 기존 방식을 유지한다. 고화질에서는 네 시트 목록과 파일이 모두 있어야 이전을 생략한다. 기본 모드에서는 해당 Hires를 생성하지 않는다.
- 새 `patches/hires_images.rb`: 최종 방식은 native `hires=`를 사용하지 않는다. 독립 고해상도 Bitmap을 최대 네 장 캐시하고 `blt`/`stretch_blt`의 source와 영역을 치환한다. 기본 모드에서는 치환을 끈다. 해제된 source는 원래 native 동작으로 넘긴다.
- `webImageProfile=scale2x-cards-v1`과 패치 본문으로 누락·변경을 감지한다. **DISPLAY_PROFILE은 noto-h2-v2 그대로다. 통합 시 번들 이전 필요.**

게임 그림은 배포물에 포함하지 않는다. 사용자 파일에서 사용자 브라우저가 만든다. direct Sprite의 bitmap/src_rect 교체는 구현하지 않았으므로 blt를 거치지 않는 개별 연출까지 개선됐다고 확인하지 않았다.

## 실제 실행과 수정 과정

1. [초기 필드 캡처](local/feedback/lane-hires-images/game/field-after-summary.png)에 카드와 한자가 실제로 표시된다. [크롭](local/feedback/lane-hires-images/game/cards-detail.png)은 동일 화면의 최근접 2배 확대다. **이 화면은 최종 source-blit 이전 연결 방식의 증거다.**
2. [초기 번들 검증](local/feedback/lane-hires-images/game/verification.json): PNG 네 개, 원본 archive·INI·ScriptsWeb 크기/CRC 보존, 경로 중복 없음, 1280×960 캔버스, 고화질 이전 생략을 확인했다. [evidence.json](local/feedback/lane-hires-images/evidence.json)은 초기 화면 해시와 시험 세이브 SHA256의 원본 일치를 기록한다.
3. 검토에서 native `hires=` 소유권 충돌 가능성을 발견했다. 일반 비트맵 생성자로 우회한 중간 방식도 실제 GC 시험 뒤 `Uncaught RuntimeError: memory access out of bounds`가 발생해 폐기했다. [중간 로그](local/feedback/lane-hires-images/gc-native-copy-failed.txt), 오류 관측 시각은 도구 출력 기준 2026-12-15T14:34:30.905Z다.
4. 최종 source-blit 방식에서 네 시트 × 2회, 총 8회의 실제 WASM 픽셀·dispose·GC 검사를 통과했다. blt와 stretch_blt 출력 픽셀을 고해상도 시트 좌표와 비교했다. [통과 로그](local/feedback/lane-hires-images/gc-source-blit-passed.txt). 계측은 `tools/hires-gc-probe.rb`, `tools/make-hires-probe.py`이며 local 전용 번들에만 넣었다.
5. 이후 공유 CDP 전체 연결이 시간초과했다. 별도 무음 Chrome 실행은 `spawn EPERM`이었다. 공유 브라우저를 종료·재시작하지 않았다. 최종 정상 게임 화면·장기 안정성·응답이 끊긴 자기 시험 context의 정리를 확정하지 못했다. 마지막 disposed-source guard는 이후 추가하여 WASM 재시험하지 못했다.

## 자동 검증과 인계

- `cd app; npm.cmd test`: **18파일, 136개 통과**. [로그](local/feedback/lane-hires-images/tests.txt). 기존 Node localStorage 실험 경고는 남는다.
- `npm.cmd run typecheck`: 통과. [로그](local/feedback/lane-hires-images/typecheck.txt).
- `npm.cmd run build`: 통과. [로그](local/feedback/lane-hires-images/build.txt).
- `node tools/test-hires-images.mjs`: 실제 브라우저 PNG 픽셀, 네 시트 출력, 기본 모드, 중복 제거, 원본 보존, 새 ZIP/기존 번들의 한국어 archive 우선순위 통과. [결과](local/feedback/lane-hires-images/browser-generator.json). source-blit 구현 후 실행했으며 이후에는 disposed-source guard·주석·시험 assertion만 바뀌었다.
- `git diff --check` 통과, `git ls-files local` 출력 없음, 비교 PNG ignore 적용 확인. 게임 EXE/DLL·npm install·push·배포·계정 작업은 하지 않았다. 변경은 미커밋 상태로 인계한다.

실제 iPhone Safari/PWA 오프라인, 메모리 한계, direct Sprite 연출, 최종 패치의 장시간 플레이는 미검증이다. 브라우저 연결 복구 후 최종 번들로 필드·아이템 카드 장면을 재촬영하고 GC 이후 장기 실행을 확인해야 한다.
