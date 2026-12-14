# 3단계(phase2): 아이폰 홈 화면 앱(PWA) 틀

먼저 `AGENTS.md`, `REPORT-phase1.md`, `local/feedback/`를 읽어라.

## 환경 (phase1과 같음)
- 너는 격리 환경이다. npm 설치·인터넷 다운로드·git 커밋·push는 Claude가 한다. 필요한 것은 `REQUESTS.md`에 정확히 적고 멈추거나, 없어도 되는 부분부터 진행하라.
- 직접 시험: Claude가 시험 전용 헤드리스 Chrome을 127.0.0.1:9222에 띄워 두었다. `HARNESS_CDP_URL=http://127.0.0.1:9222`로 Playwright `connectOverCDP`를 써서 페이지를 열고 시험하라(`tools/harness.mjs` 참고). 개발 서버는 네가 직접 띄울 수 있으면 띄우고(예: `python -m http.server`), 안 되면 REQUESTS.md에 요청하라. 아이폰 크기는 viewport 390×844, 터치 에뮬레이션으로 확인하라.
- phase1 결과: 한글판이 PC 브라우저에서 타이틀 → 오프닝 → 필드 이동까지 동작함(증거 local/feedback/verify1/). 키: RetroArch A=z(결정), B=x(취소), Y=a, X=shift, L=q, R=w, start=alt.

## phase1에서 넘어온 화면 문제
- 대사 이름 앞에 `?`가 찍힌다(예: `?「글쎄…」`, `?「카카로트, 이 별의 …」`, 증거 local/feedback/verify1/opening30.png, opening90.png). 원래는 특수 기호나 공백(예: 전각 공백, 화살표, 일본어 기호)일 가능성이 크다. 원본 문자 코드를 확인하고 글꼴에 없는 글자는 대체 글꼴(예: Neo둥근모, 게임 동봉 UmePlus)로 보충하거나 알맞은 문자로 바꿔라.

## 목표
아이폰 Safari에서 홈 화면에 추가해 쓰는 앱. 처음 한 번 사용자가 파일을 넣으면 그 뒤로는 오프라인으로 바로 게임이 시작된다.

## 요구 사항
1. **구성**: Vite + TypeScript 정적 사이트(`app/`). 게임 자료는 절대 포함하지 않는다. 실행기 js/wasm(mkxp-z libretro, Unlicense)과 Nostalgist(MIT, 라이선스 확인), 우리 패치·글꼴(OFL)은 포함 가능. 각 라이선스 고지를 `app/public/licenses/`에 둔다.
   - 실행기 래퍼는 Nostalgist를 npm에서 받는 대신, 시연 페이지 번들에서 쓰는 방식과 같은 설정으로 직접 호출하거나, Claude에게 `npm install nostalgist@<버전>`을 REQUESTS.md로 요청한다. `local/runner-src/site/nostalgist/`의 소스를 참고하라.
2. **파일 넣기**: 시작 화면에 「게임 파일 넣기」. 사용자는 아이폰 「파일」 앱에서
   - 원본 zip(`DragonBallZ_RPG_Ver1.072.zip`)과 한국어화 패치 zip(비밀번호가 걸려 있음 — 비밀번호 입력 칸을 두고, 값은 코드·저장소에 넣지 않는다)
   - 또는 PC에서 미리 만든 `.mkxpz` 한 개
   중 하나를 고른다. 앱이 phase1의 묶음 생성 로직(JS 판)으로 최종 묶음을 만들어 **OPFS**(없으면 IndexedDB)에 저장한다. zip 해제는 fflate 등 가벼운 라이브러리(암호 zip은 ZipCrypto 지원 여부 확인, 필요하면 직접 구현). 400MB급이라 메모리를 한 번에 다 잡지 않도록 스트리밍/조각 처리에 신경 쓴다.
3. **실행**: 저장된 묶음으로 바로 게임 시작. 화면은 640×480을 세로 화면 위쪽에 꽉 차게(정수배가 아니어도 비율 유지), 아래쪽에 가상 패드.
4. **조작**: 가상 패드(십자, 결정 A, 취소 B, 메뉴/X, Y, L, R — 게임 설명서의 버튼 쓰임새 참고: C=고속/정렬, X/Y/L/R 다수 사용), 블루투스 게임패드(Gamepad API, 8BitDo) 둘 다. RetroArch 쪽 키 배치와 맞춰 실제 게임 버튼(RGSS2 Input::C, B, X, Y, Z, L, R, A)에 정확히 대응되게 하고 대응표를 문서로 남긴다.
5. **저장**: 게임 세이브(Save*.rvdata)와 설정이 앱을 지웠다 켜도 남게(OPFS 영속, `navigator.storage.persist()` 요청). 세이브 내보내기/가져오기(파일로) 메뉴.
6. **COOP/COEP**: 실행기가 SharedArrayBuffer가 필요하면 GitHub Pages에서도 되도록 coi-serviceworker 방식 사용. PWA 서비스워커(오프라인 캐시)와 충돌하지 않게 하나로 합친다.
7. **소리**: 아이폰은 첫 터치 뒤에만 소리가 난다. 시작 버튼 터치로 오디오를 깨운다.
8. **배포 준비**: `npm run build` 결과물이 GitHub Pages 하위 경로(`/dbzrpg/` 등 상대 경로)에서 동작하도록. 실제 배포는 Claude가 한다.

## 산출물
- `app/` 소스, 단위 시험(vitest 등)으로 묶음 생성·키 대응·저장 로직 검증.
- `REPORT-phase2.md`: 구조, 실행 방법, Claude가 브라우저·아이폰 크기로 확인할 항목 목록.
