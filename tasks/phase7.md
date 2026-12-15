# phase7 — 글자 선명도 비교 사진 (배포 없음)

## 배경
아이폰 실기에서 "글자가 너무 거칠어서 잘 안 보인다"는 피드백. 의심 원인 두 가지:
1. 확대 방식: 현재 `app/src/runner.ts` 의 `retroarchConfig` 가 `video_smooth:false, video_scale_integer:false`
   → 게임 화면을 아이폰에 약 2.1배 같은 어중간한 배율로 최근접 확대 → 획 굵기가 들쭉날쭉.
2. 폰트 크기: `Galmuri11` 은 12px 격자 도트 폰트인데 게임은 기본 20px, 곳곳에서 17/18/24/32px 로 그림
   (`local/ko-x/scripts` 에서 `font.size =` 검색). 설계 크기의 정수배가 아니라 뭉개질 수 있음.

## 할 일
같은 장면들을 아래 조합으로 찍어 한 장짜리 비교 사진을 만든다. 이번 단계는 **비교 사진만** — 배포용 코드 변경은 하지 않는다
(비교를 위해 필요한 실험용 옵션/스크립트 추가는 허용. 기존 시험은 계속 통과해야 함).

### 폰트 후보
- F1: Galmuri11 (현재)
- F2: Noto Sans KR (`C:/Windows/Fonts/NotoSansKR-VF.ttf`, OFL). 가변 폰트를 FreeType이 제대로 쓰는지 확인. 안 되면 정적 Regular 인스턴스로 만들어 쓴다(fontTools 등 로컬 도구로). 복사본은 `local/` 아래에만 둔다.
- F3(선택): 로컬에 OFL 한글 폰트가 더 있으면 하나 추가해도 됨. 맑은 고딕 등 비자유 폰트는 금지.

폰트는 번들(`.mkxpz`) 안 `Fonts/` 와 `bundle.ts`/`phase1_build.py` 의 `fontSub` 별칭으로 들어간다. 비교용 번들은 `local/` 아래에 따로 만든다.

### 확대 방식 후보
- S1: 현재 (최근접, 정수배 아님)
- S2: `video_smooth:true` (쌍선형)
- S3: sharp-bilinear — 정수배로 먼저 키우고 남는 비율만 부드럽게. RetroArch 셰이더(`sharp-bilinear-simple` 등)를 쓰려면 외부 CDN 금지, 저장소에 자체 포함(라이선스 확인) 해야 하고, 또는 캔버스를 정수배 크기로 렌더 후 CSS 부드럽게 확대하는 식 등 방법은 자유. 어떤 방법이 실제로 되는지 확인해 쓴다.

### 촬영 조건
- 아이폰 세로 흉내: 뷰포트 390×844, deviceScaleFactor 3 (실제 기기 픽셀로 캡처).
- 장면 최소 3개: ① 타이틀 메뉴 ② 대사 창이 떠 있는 장면(오프닝 등) ③ 메뉴/상태창처럼 작은 글씨가 많은 화면. 기존 하네스 단계 파일(`tools/steps-*.json`, `local/feedback/steps-*.json`)을 재사용.
- 조합: 최소 F1S1(현재), F1S3, F2S1, F2S3. 가능하면 S2 도 포함.
- 결과물 `local/feedback/phase7/`:
  - 조합별 원본 캡처 PNG
  - `compare-<장면>.png`: 조합을 나란히 붙이고 각 칸에 라벨(F1S1 등). 글자 부분은 확대 크롭(같은 영역)도 같이.
  - 글자 넘침/잘림(F2 는 폭이 달라 창 밖으로 넘칠 수 있음) 여부를 눈으로 확인해 보고서에 적는다.

## 환경
- CDP 크롬: `HARNESS_CDP_URL=http://127.0.0.1:9222` (50MB 넘는 파일 업로드는 CDP 불가 → 필요하면 기존 방식대로 하네스가 로컬 번들 경로를 직접 쓰게)
- 앱 서버: http://127.0.0.1:8794/dbzrpg/ (app/dist 를 서빙. 다시 빌드하면 반영)
- 예전 실험 러너: http://127.0.0.1:8790/ (local/runner/aeth)
- 게임 원본/패치 비번은 저장소에 넣지 말 것. 이미 만든 `local/runner/aeth/aetherion.mkxpz` 를 기반으로 Fonts 만 바꾼 변형 번들을 만들면 빠르다.

## 보고
`REPORT-phase7.md` (한국어): 조합별 사진 경로, 관찰(선명도·넘침), 추천 조합과 이유, 실제 배포 시 필요한 변경(기존 사용자 번들 재가져오기 필요 여부, 폰트 용량 — 서브셋 필요성 포함). 검증한 것만 주장.
커밋은 해도 되지만 `local/` 과 폰트 바이너리는 커밋 금지.

## 방향 전환 (사용자: "글자 전부 별론데?") — 지금까지 조합(F1/F2 × S1/S3)은 전부 탈락
원인: 게임이 글자를 640×480 원해상도에서 **안티에일리어싱된 어중간한 크기**로 찍어서, 어떻게 확대해도 뭉개진다. 지금 찍은 사진(F1S1/F1S3/FVS1/FVS3)은 "전" 비교용으로 남겨 두고, 아래 두 방향을 새로 시도해 같은 장면(타이틀 메뉴·대사창·옵션 화면)으로 비교 사진을 만든다.

### 방향 H — mkxp-z 고해상도(Hires) 렌더
mkxp-z 에는 내부 해상도를 키워 글자를 고해상도로 그리는 설정이 있다(`enableHires`, `framebufferScalingFactor`, `textureScalingFactor`, `atlasScalingFactor` 등 — mkxp.json 키; 번들 config 는 `app/src/bundle.ts` 의 `config` / `tools/phase1_build.py`). 
- 이 libretro wasm 빌드가 그 키를 지원하는지 런너 js/wasm 문자열과 실제 실행으로 확인.
- 지원하면 2배(가능하면 3배)로 렌더해 글자가 실제로 선명해지는지, WASM 메모리 증가량(아이폰 한도 고려, 지금 약 600MB), 속도(fps) 측정.
### 방향 P — 도트 폰트를 설계 크기 그대로(안티에일리어싱 없이) + 정수배 확대(S3)
- 도트 폰트는 설계 픽셀 크기의 정수배에서만 깨끗하다. `patches/font.rb` 에서 Font#size= / Font.default_size 를 가로채 게임의 17/18/20/22/24 등을 폰트 설계 크기(예: 12, 16)로 맞춘다(창 넘침 확인).
- 후보: Galmuri11(12px 격자) 를 12 또는 24 로, 둥근모꼴(Neo둥근모, 16px, OFL) 을 16 으로, Galmuri14 등. 네트워크로 공식 배포처(GitHub 릴리스)에서 OFL 폰트를 받아도 된다(local/ 에만 저장, 라이선스 확인).
- mkxp-z 가 폰트 안티에일리어싱 끄는 설정이 있으면 사용, 없으면 결과 픽셀이 0/255 로 깔끔한지 확인.
### 결과
`local/feedback/phase7/compare2-<장면>.png`: 지금(F1S1) vs H 2배 vs H 3배 vs P 후보들. 각 칸 라벨. 글자 부분 확대 크롭. REPORT-phase7.md 에 추천과 메모리·속도 수치.

## 지휘자 추가 (최우선)
H3 가 확실히 낫다. 고해상도 렌더에서는 매끈한 폰트도 진짜로 매끈하게 나오므로 **H3 + Noto Sans KR**, **H2 + Noto Sans KR** 도 같은 장면으로 찍어 비교에 넣어라. 그리고 H2/H3 의 WASM 메모리 최대치와 fps(대사·전투 장면), 타이틀 이미지 글자 상태를 REPORT 에 숫자로. 다른 P 후보는 그만 찍어도 된다. 빨리 끝내라.
