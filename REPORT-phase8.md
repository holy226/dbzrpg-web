# phase8 — H2/Noto 고해상도 글자와 그림자 끔 기본 적용

작성일: 2026-12-15. 본 저장소와 포트 8794에서 작업했다. 게임 원본·추출 자료·실험 번들·스크린숏은 모두 `local/`에만 보관했다.

## 적용 내용

- 기본값은 **고화질: Noto Sans KR Regular 400 + H2**다. `enableHires:true`, framebuffer/texture/atlas 세 배율 2.0, 논리 화면 640×480, 내부 출력 1280×960을 사용한다.
- 기존 사용자는 ZIP을 다시 고르지 않는다. 앱을 열면 OPFS의 기존 무압축 `.mkxpz`에서 설정·폰트·웹 그림자 패치만 자동 이전한다. 진행률을 표시하고 완료 전에는 시작 버튼을 막는다. 이미 같은 설정·패치이면 폰트 요청과 이전을 생략한다.
- 새 묶음을 별도 파일에 기록하고 보존 항목의 CRC를 검사한 다음에만 `active`를 전환한다. 실패하면 새 출력만 버리고 기존 번들을 유지한다. 세이브 경로와 `Game.ini`/저장 식별자는 바꾸지 않는다. Web Lock으로 앱의 동시 가져오기·이전을 직렬화한다.
- ★ 메뉴에 **글자: 고화질 / 기본** 선택을 추가했다. 기본 모드는 Noto를 유지하고 세 배율을 1로 낮춘다. 선택은 저장되며 다음 실행부터 적용된다는 안내를 표시한다. 시작 직전에 실제 번들 설정을 읽어 다른 탭의 선택과 캔버스 크기가 어긋나지 않게 했다.
- 추가 사용자 결정에 따라 **글자 그림자는 기본 끔**이다. `Web/text_shadow.rb`를 preload로 넣어 `Font.default_shadow`를 false로 설정하고, 기본값 setter와 `Font#shadow=`를 가로챈다. 게임이 개별로 true를 지정해도 끔 모드에서는 false를 유지한다. 고화질·기본 모두 같은 정책이다. ★ **글자 그림자: 끔 / 켬**을 저장하고 다음 실행부터 적용한다. 켬에서는 기본값을 true로 두고 게임의 개별 설정을 허용한다. 프로필을 `noto-h2-v2`로 올려 앞선 Noto 번들도 자동으로 패치를 받는다.
- `bundle.ts`, `import.worker.ts`, `tools/phase1_build.py` 모두 같은 폰트·H2·직접 별칭을 사용한다. 기존 스크립트의 Galmuri 요청도 바로 Noto로 연결한다. 기존 사용자의 게임 스크립트와 데이터는 자동 이전에서 보존한다.

외부 설정 주입을 먼저 조사했다. 현재 libretro는 번들을 PhysFS `/Game`에 마운트한 뒤 `mkxp.json`을 읽고, 일반 mkxp-z의 사용자 설정 병합은 `#ifndef MKXPZ_RETRO`로 제외한다. hires·fontSub 코어 옵션도 없고 세이브 overlay는 설정 읽기 뒤에 붙는다. 폰트만 외부 주입해도 H2 설정을 해결하지 못하므로 자동 이전을 채택했다. 소스 위치와 제한은 [조사 기록](local/feedback/phase8/runtime-research.md)에 있다. 외부 설정이 무시되는 별도 브라우저 부정 실험을 했다는 뜻은 아니다.

## 폰트와 문자 검증

phase7 Windows Noto 원본에는 실제 게임 표시문자 134개가 없었다. 공식 **Noto Sans CJK KR 2.004** 전체 TTF를 정적 weight 400으로 변환하고 필요한 문자만 서브셋했다. 마지막 누락 `U+2252`는 공식 Noto Sans Math의 글리프 하나를 보충했다. FreeType family는 `Noto Sans KR`, style은 `Regular`다.

| 항목 | 확인 결과 |
|---|---:|
| 배포 폰트 | **3,921,800바이트 / 약 3.74MiB** |
| phase7 정적본 | 6,225,324바이트 → 약 37% 감소 |
| 원본·한국어화 Data 검사 | 283파일, 문자열 172,996개 |
| 실제 게임 표시문자 | 2,989개, 누락 0 |
| 한글 완성형 | 11,172개, 누락 0 |
| 최종 cmap | 14,331자 |
| phase7과 공통인 게임문자 | 2,855개 모두 윤곽·가로 메트릭 동일 |

ASCII·가나·기호도 포함했다. Ruby 코드를 실행하지 않고 Marshal 문자열과 Scripts 압축 본문에서 문자 집합을 추출했다. 저작권·출처 URL·원본 SHA256·OFL 전문은 `app/public/licenses/OFL-NotoSansKR.txt`와 `NOTICE.txt`에 동봉했다. 예약 이름 `Source`는 사용하지 않는다. 원본 전체 폰트와 실제 게임 문자 목록은 배포하지 않는다.

배포 폰트 SHA256: `7096780a8e2cf4e41b4b9091805f9c752a645d62936e6ca4810cb64c83b63dc2`.

근거: `local/feedback/phase8/font/coverage.json`, `phase7-source-coverage.json`, `raster-evidence.json`, `font-raster.png`. 재현 도구: `tools/phase8_font.py`. 그림자 끔 패치까지 담은 Python 번들도 실제 생성해 **439,970,901바이트, 1,249항목 전체 CRC 통과, 보호 입력 해시 불변**을 확인했다(`shadow/build-evidence.json`). Python 빌더는 기본 끔이며 명시적 `--text-shadow`로 켤 수 있다.

## 화면과 성능

가로·세로 게임/패드 배치는 유지했다. 내부 캔버스를 고화질 1280×960, 기본 640×480으로 고정하고 최종 CSS 축소는 `image-rendering:auto`로 처리한다. `video_smooth:false`, `video_scale_integer:false`를 유지해 내부 출력과 캔버스를 1:1로 맞춘다. 생성 실행기의 ResizeObserver가 CSS/DPR 크기로 내부 해상도를 덮지 않도록 빌드 패치를 넣었다.

Nostalgist의 inline `pixelated`가 보통 CSS보다 우선하는 것을 첫 실제 촬영에서 발견했다. `#canvas{image-rendering:auto!important}`로 수정한 뒤 아래 최종 촬영에서 computed style `auto`를 확인했다. 첫 실패는 `local/feedback/phase8/browser/`에 보존하고 최종 결과에서 제외했다.

뷰포트 **390×844, DPR 3**, PNG **1170×2532**, 게임 표시 영역 **390×292.5**다. 아래 파일은 그림자 끔을 기본 적용한 최종판이며 CSS를 시험에서 강제로 바꾸지 않았다. 그림자 추가 전 결과는 `browser-final/`에 별도로 보존했다.

| 장면 | 화면 | FPS | 120회 시간 |
|---|---|---:|---:|
| 타이틀 | [title.png](local/feedback/phase8/browser-shadow-final/title.png) | 37.003 | 3.243초 |
| 오프닝 대사 | [dialogue.png](local/feedback/phase8/browser-shadow-final/dialogue.png) | 32.877 | 3.650초 |
| 옵션 | [options.png](local/feedback/phase8/browser-shadow-final/options.png) | 32.043 | 3.745초 |

관측 최대 WASM 메모리는 **643,301,376바이트 = 613.5MiB**다. `Graphics.update` 120회 완료 시간을 측정하고 장면 진입 뒤 첫 구간을 버린 다음 완전한 구간을 사용했다. 기존 B0 번들의 진단 프로브를 보존해서 사용하므로 로그의 `label=B0`는 옛 프로브 이름이며 렌더 설정이 기본이라는 뜻이 아니다. 실제 Bitmap 160×48의 hires 출력 320×96과 내부 캔버스 1280×960도 확인했다.

★ 메뉴에서 기본과 그림자 끔을 선택한 직후에는 기존 1280×960 실행이 유지되고, 페이지를 다시 연 뒤 **640×480·`hires=nil`**로 바뀌는 실제 타이틀을 확인했다. 기본 모드의 관측 WASM 최대는 **617,676,800바이트 = 589.0625MiB**이며 FPS는 별도 측정하지 않았다. 화면: [전환 안내](local/feedback/phase8/browser-shadow-continuation/quality-basic-shadow-off-next-start.png), [기본 모드 타이틀](local/feedback/phase8/browser-shadow-continuation/title-basic.png).

Windows HeadlessChrome 158.0.8127.108, SwiftShader 환경이다. `--mute-audio` 명령줄을 확인했고 추가 무음 라우팅도 사용했다. 오디오 시계는 동작한다. 공유 PC의 다른 작업 부하를 통제하지 않아 phase7과의 엄밀한 성능 향상 비교로 해석하지 않는다. FPS는 짧은 단일 표본이며 표시 프레임 전체·장시간 전투의 평균이나 최저값이 아니다. WASM 값은 관찰한 가장 큰 단일 Memory 버퍼이며 JS 힙·브라우저 전체·GPU 메모리를 포함하지 않는다.

타이틀 메뉴는 원래 이미지 글자를 복사하는 경로여서 Noto 교체만으로 이미지의 원본 세부 묘사가 늘지는 않는다. 촬영한 대사와 옵션에서 글자 잘림·행 넘침은 관측하지 못했으며 전체 게임 창을 검증했다는 의미는 아니다.

## 그림자 끔·켬 확인

실제 코어에서 `Font.new.shadow = true`와 `Font.default_shadow = true`를 요청한 뒤 getter로 정책을 검사했다. 고화질 끔과 기본 끔에서는 `enabled=false default=false forced_true=false`, 고화질 켬에서는 세 값 모두 true가 출력됐다. 단순히 설정 파일에 false를 기록한 것만으로 판단하지 않았다. 세 프로필 모두 기존 세이브 해시가 유지됐다.

같은 오프닝 대사를 촬영한 [끔/켬 확대 비교](local/feedback/phase8/browser-shadow-continuation/text-crops/shadow-comparison.png)에서 끔의 단일 획과 켬의 겹친 검은 그림자를 확인했다. 원본 1170×2532 화면의 동일 영역 `(21,484)–(671,657)`을 잘라 최근접 보간으로 3배 확대했다. 원본 글자를 보정하거나 다시 그리지 않았다. 크롭 좌표·원본 경로·SHA256은 같은 폴더의 `manifest.json`에 기록했다. 도구는 `tools/crop-phase8.py`다.

★ 메뉴의 [켬 선택 안내](local/feedback/phase8/browser-shadow-final/shadow-on-next-start.png)와 다음 실행의 [실제 대사](local/feedback/phase8/browser-shadow-continuation/dialogue-shadow-on.png)를 구분해 보존했다. 그림자 끔 타이틀·대사·옵션은 `browser-shadow-final/`, 같은 빌드의 켬 비교 및 이어서 수행한 기본 모드 검증은 `browser-shadow-continuation/`에 있다.

## 기존 사용자와 실패 보존

`tools/test-phase8.mjs`로 B0 옛 번들 **441,425,219바이트**와 기존 실제 `Save1.rvdata`/`WebSettings.ini`를 OPFS에 넣고 새 앱을 열었다. 파일 선택 UI를 다시 사용하지 않고 자동 이전을 수행했다.

- **게임 1,246항목 CRC·크기 동일**. `mkxp.json`을 변경하고 Galmuri 폰트·라이선스를 Noto 파일로 교체했으며 `Web/text_shadow.rb`를 추가했다. 배포 폰트와 번들 내부 폰트의 SHA256이 일치한다.
- 진행률과 이전 중 시작 버튼 비활성화를 관측했다. 다운로드에 HTTP 503을 강제로 반환한 시험에서도 기존 active·번들·세이브를 유지했다(`browser/verification.json`).
- 실제 Save1 **167,212바이트**, SHA256 `5ad0af3d86469da532bb8361306327525312cf2c87f48e124f9b9d7c206e0e40` 보존. WebSettings **63바이트**, SHA256 `5921154eed74e94253745498511bbd84e4794f43c8119b3dc328d4f7afd73eda` 보존.
- 그림자 추가 전에는 이전 전 → 고화질 → 기본의 세 단계 해시 일치와 하네스 완료를 확인했다(`browser-final/verification.json`). 그림자 최종판의 원자료는 `browser-shadow-final/`에 구분했다. 이 시험에서 high/off 촬영 후 기본 품질 저장키가 없는 상태를 하네스가 잘못 비교해 중단했으며, 제품의 기본값 high 처리는 정상이다. 해당 실패를 보존하고 키 정규화를 고친 이어서 실행하는 시험으로 켬·기본 검증을 분리했다.
- 이어서 수행한 최종 시험은 **종료 코드 0, `status=complete`, 오류 목록 0건**이다(`browser-shadow-continuation/verification.json`, `summary.json`). 앞선 끔 촬영의 원본 경로·검증 파일 SHA256·동일 앱 해시를 기록한 뒤 고화질 켬과 기본 끔을 실제 재실행했다. 세 경우 모두 Save1·WebSettings 해시가 동일하다. 소유 시험 context를 닫았으며 기존 공유 Chrome 탭은 유지했다.
- 쓰기 실패·보존 파일 CRC 실패·동일 프로필 재이전 생략은 별도의 단위시험으로 검사했다. 의도한 실패를 성공으로 집계하지 않았다.

게임 계측 시험은 라우팅을 위해 해당 context의 서비스워커를 차단하고 COOP/COEP 헤더를 더했다. 따라서 이 캡처를 실제 오프라인 PWA 검증으로 주장하지 않는다. 실제 서비스워커를 쓰는 별도 오프라인 시험 결과는 아래에 구분한다.

## 추가 오프라인 시험의 한계

그림자 요구가 추가되기 전 빌드 `b4f3e4826ce0f137`에서 실제 서비스워커 설치와 Noto·OFL·버전별 실행기의 캐시 저장은 확인했다. 그러나 네트워크를 끈 뒤 새로고침하는 시험은 격리 준비 상태에서 시간 초과되어 **오프라인 자동 이전 검증을 통과하지 못했다**. 이후 CDP 재연결이 온라인 에뮬레이션에 영향을 주었을 가능성도 있어 앱 원인으로 단정하지 않는다. 캐시 HTML의 COOP/COEP 헤더는 확인했으나 정확한 실패 탐색 응답 헤더는 확보하지 못했다.

합성 최소 번들·가짜 세이브를 사용한 별도 시험이며 실제 게임 시험과 구분한다. 자세한 범위와 실패 기록은 `local/feedback/phase8/offline-final2/추가시험-미확정.md`, `verification.json`, `read-only-diagnostic.json`에 있다. 현재 그림자 최종판의 실제 오프라인 재실행 및 iPhone PWA는 미검증이다.

## 검증과 인계

- 앱 `npm test`: **17파일 130개 통과** — `local/feedback/phase8/unit-shadow-final.txt`.
- `npm run typecheck`, `npm run build`: 종료 코드 0 — `typecheck-shadow-final.txt`, `build-shadow-final.txt`.
- Python **30시험 통과** — `shadow/python-tests.log`.
- 독립 코드 검토: 추가 중요 결함 없음 — `final-review.md`, `shadow-review.md`. 구 서비스워커의 고정 URL 실행기 혼용은 빌드판을 넣은 실행기 파일명과 사전 캐시로 수정했다. 서로 다른 탭의 품질 차이는 시작할 번들 설정을 다시 읽도록 수정했다. Ruby 패치만 수정해도 새 빌드판이 생성되도록 해시 입력에 `patches/`를 포함했다.
- 최종 빌드판 `f8464600865fe4a8`, 앱 `index-NNYLXe7h.js`의 SHA256은 `6a4aacbf18442f824a2a365eb6d3f34faa4e975ef95f52cc071036514b2b228a`다. 고화질·기본 실행에서 버전별 실행기 `mkxp-z_libretro.f8464600865fe4a8.js`의 실제 요청을 확인했다.
- `git diff --check` 통과. 추적된 `local/` 파일과 `app/public`·`app/dist`의 게임 번들/rvdata/EXE/DLL은 0개다(`scope-audit-shadow.json`). 배포에 추가한 폰트는 OFL 서브셋 한 개이며 Windows Fonts 원본을 넣지 않았다.

실제 iPhone Safari/PWA 설치·메모리 압박·장시간 플레이·Bluetooth 게임패드는 이번 데스크톱 검증 범위 밖이다. 게임의 Windows 실행 파일과 DLL 실행, push, 저장소 생성, 배포, 결제·계정 생성은 하지 않았다. `.git` 쓰기 제한으로 브랜치 생성이 거부됐으며 커밋하지 않고 변경을 남긴다. 기존 `.claude/`와 `docs/superpowers/`는 그대로 보존했다. 지휘자가 검토·커밋할 수 있도록 이 보고서와 `PROGRESS.md`로 인계하며 다음 단계는 진행하지 않는다.
