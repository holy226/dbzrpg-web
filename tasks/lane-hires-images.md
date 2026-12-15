# 레인 10 — 카드 이미지·한자 이미지 고해상도화 (포트 8815)
사용자 요청: "카드 이미지랑 한자 이미지" 도 고해상도로(격신프리저 웹판에서 카드 HD 를 했던 것처럼).
mkxp-z 는 `enableHires` 일 때 번들 안 `Hires/Graphics/...` 에 같은 이름의 고해상도 그림(textureScalingFactor 배, 지금 2배)이 있으면 그걸 쓴다
(근거: `D:/격신프리저2/rpg-web/local/runner-src/mkxp-z/tests/hires-bitmap/` 와 mkxp-z 소스의 hires 로드 경로 — 실제 경로 규칙을 소스에서 확인).
1. 게임에서 "카드" 그림과 "한자" 그림이 무엇인지 찾는다: Game.rgss2a(키 0xDEADCAFE, `tools/phase0_extract.py`) 안 Graphics/Pictures 등과 스크립트(`D:/격신프리저2/rpg-web/local/ko-x/scripts`)에서 카드·한자 그림을 쓰는 곳. 한국어 패치(`D:/격신프리저2/rpg-web/local/kopatch`)가 바꾼 그림이면 그 판을 기준으로.
2. 확대 방식 비교: 최근접 2배(원본 그대로), 픽셀아트 전용 확대(xBRZ/hqx 류 — 파이썬/노드 구현 직접 작성 가능), 가능하면 AI 확대(Real-ESRGAN 애니 모델 등을 로컬에서 실행할 수 있으면). 한자 그림이 글자라면 **폰트(Noto Sans CJK, 같은 위치·크기)로 다시 그린 2배 그림**이 가장 깨끗할 수 있으니 그 방법도.
3. 대표 카드 5장·한자 그림 5개로 비교 사진 `local/feedback/lane-hires-images/compare-*.png` 를 먼저 빨리 만들어라(지휘자가 사용자에게 보여줌). 
4. 고른 방식으로 전체를 만들어 `Hires/Graphics/...` 로 번들에 넣는 경로를 구현: 기존 번들 자동 이전(`app/src/display-migration.ts`)과 새 가져오기에서 사용자 기기에서 생성하거나(원본 그림은 사용자 번들에만 있으므로 **배포물에 게임 그림을 넣으면 안 된다**) — 즉 확대 처리는 사용자 기기(브라우저)에서 원본으로부터 만들어야 한다. AI 확대처럼 기기에서 못 돌리는 방식이면 보고만.
5. 실제 게임 화면에서 카드·한자 그림이 바뀐 캡처. 보고서 REPORT-lane-hires-images.md.

## 공통 환경 (병렬 4레인 — 반드시 지킬 것)
- 너는 4개 병렬 레인 중 하나다. **이 작업 폴더(git worktree) 안만 수정**. 다른 폴더는 읽기만.
- 현재 앱 상태: phase8 적용됨(REPORT-phase8.md) — Hires 2배 + Noto Sans KR 서브셋, 그림자 끔, 기존 번들 자동 이전(`app/src/display-migration.ts`, `display-profile.ts`의 `DISPLAY_PROFILE`).
- 루비 웹 패치를 추가하면 `patches/` 에 **새 파일**로 만들고 preload 목록(`display-profile.ts` 의 preloadScript 구성)에 등록. `DISPLAY_PROFILE` 값은 올리지 말 것(통합 때 지휘자가 올림) — 대신 보고서에 "번들 이전 필요"를 적어라.
- 게임 번들(읽기 전용): `D:/격신프리저2/rpg-web/local/runner/aeth/aetherion.mkxpz` (옛 Galmuri 번들 — 앱이 열면 자동 이전됨). 게임 스크립트: `D:/격신프리저2/rpg-web/local/ko-x/scripts`. 이전 캡처·하네스 예: `D:/격신프리저2/rpg-web/local/feedback/phase8`, `tools/`.
- `app/node_modules` 는 junction. npm install 금지.
- 시험 서버: `cd app && npm run build` 후 `PORT=<내 포트> python tools/serve-phase2.py` (백그라운드) → `http://127.0.0.1:<내 포트>/dbzrpg/`.
- 시험 크롬: CDP `HARNESS_CDP_URL=http://127.0.0.1:9222` 공유(소리 꺼진 상태). 새 context 만들고 끝나면 닫기. 직접 chrome 실행은 EPERM 일 수 있음.
- 시험 크롬 소리 끔 유지. 게임 자산·비번 커밋 금지(`local/`). Game.exe 실행·push·배포 금지.
- `cd app && npm test && npm run build` 통과 유지, 변경 동작엔 자동 시험 추가.
- git 커밋은 권한 문제로 실패할 수 있다 — 실패하면 그대로 두면 지휘자가 커밋.
- 보고서는 한국어, 검증한 것만. 중간에 묻지 말고 끝까지. 빨리.
