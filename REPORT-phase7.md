# phase7 — 고해상도 렌더와 글꼴 비교

작성일: 2026-12-15. `tasks/phase7.md` 마지막 「지휘자 추가 (최우선)」에 따라 H3+Noto Sans KR, H2+Noto Sans KR를 우선 비교했다. P 추가 촬영은 중단했다. 배포용 앱·실행기·패치는 수정하지 않았으며 이번 작업에서 만든 실험 번들, 스크립트, 게임 화면은 모두 `local/feedback/phase7/`에만 둔다. 작업 중 외부에서 바뀐 `tools/mem-probe.mjs`는 건드리지 않았다.

## 결과와 추천

**다음 실기기 시험은 H2 + Noto Sans KR(HN2)를 우선 권장하고, H3 + Noto Sans KR(HN3)를 고화질 기준 후보로 남긴다.** 두 Noto 조합 모두 F1S1보다 대사와 옵션 글자의 획이 또렷하며, H3 갈무리의 도트 계단과 달리 곡선이 더 매끈하다. 이번 정지 화면에서 HN2와 HN3의 차이는 작고 HN2의 측정 FPS가 더 높았다. 두 조합의 대사 3행·옵션 11행·전투 선택 창에서 창 밖 넘침이나 끝 글자 잘림은 관측하지 못했다. 전체 게임의 모든 창까지 보장하는 결과는 아니다.

H3를 바로 배포 기본값으로 확정하지는 않는다. 아래 PC 소프트웨어 GPU 측정에서 60 FPS를 충족하지 못했고 실기기 성능을 확인하지 않았다. 후속 단계에서는 HN3의 시각 품질을 기준으로 실제 iPhone에서 HN2와 성능·안정성을 비교하는 것이 적절하다.

## 비교 사진

공통 조건은 세로 뷰포트 390×844, DPR 3이며 원본 PNG는 1170×2532다. 본문 비교판 3장에는 동일 좌표의 게임 화면과 글자 확대 크롭을 넣었다. 추가 전투 비교판은 게임 영역을 원본 픽셀 그대로 나란히 배치했다.

| 장면 | 비교판 |
|---|---|
| 첫 오프닝 대사 | [compare2-dialogue.png](local/feedback/phase7/compare2-dialogue.png) |
| 옵션의 작은 글씨 | [compare2-menu.png](local/feedback/phase7/compare2-menu.png) |
| 타이틀 메뉴 | [compare2-title.png](local/feedback/phase7/compare2-title.png) |
| 연습 전투 선택 화면 — HN2/HN3 | [compare2-battle.png](local/feedback/phase7/compare2-battle.png) |

| 표기 | 설정 | 원본 화면 폴더 |
|---|---|---|
| F1S1 | 현재 Galmuri11, 최근접 확대 | `local/feedback/phase7/F1S1/` |
| H3 | Galmuri11, 내부 Hires 3배 | `local/feedback/phase7/H3/` |
| HN2 | Noto Sans KR Regular 400, 내부 Hires 2배 | `local/feedback/phase7/HN2/` |
| HN3 | Noto Sans KR Regular 400, 내부 Hires 3배 | `local/feedback/phase7/HN3/` |
| P12 | Galmuri 설계 12px, 단색 래스터, 기존 완료본 | `local/feedback/phase7/P12/` |

각 폴더의 `title.png`, `dialogue.png`, `menu.png`가 원본이다. HN2/HN3에는 `battle.png`, `verification.json`, `runner-log.txt`도 남긴다. 비교판의 원본·좌표·해시는 `compare2-manifest.json`, `compare2-battle-manifest.json`에 기록한다. P24는 중단 당시 타이틀만 있어 최종 비교판에서 제외한다.

## 실제 고해상도 지원 확인

실행 중인 libretro WASM에서 Hires 설정이 적용됐다. 논리 화면 640×480을 유지한 채 HN2 출력은 1280×960, HN3 출력은 1920×1440이다. 논리 Bitmap 160×48의 `Bitmap.hires`는 각각 320×96, 480×144이며 RGBA 버퍼는 122,880바이트, 276,480바이트다. 설정 이름이 존재하는지만 확인한 결과가 아니라 실제 런타임 로그와 래스터를 확인한 결과다.

사용한 키는 `enableHires:true`, `framebufferScalingFactor`, `textureScalingFactor`, `atlasScalingFactor`이며 세 배율을 모두 2 또는 3으로 맞췄다. `video_smooth:false`, `video_scale_integer:false`를 유지하고 캔버스 크기를 내부 출력에 맞춘 뒤 CSS로 390×292.5에 표시했다. 최종 CSS 보간은 `image-rendering:auto`다. 셰이더나 외부 CDN은 사용하지 않았다.

이번 Chrome DPR3 모의 환경에서 기존 `devicePixelContentBoxSize`가 390×293을 반환해 F1S1 캔버스는 390×293이었다. 따라서 이 비교는 실제 기록된 캔버스 조건의 비교이며, Safari가 같은 값을 반환한다고 주장하지 않는다. HN2/HN3 캔버스·표시 크기와 DPR은 각 `verification.json`에 있다.

## 메모리와 FPS

| 최종 조합 | 내부 출력 | 대사 FPS / 120회 시간 | 전투 선택 화면 FPS / 120회 시간 | 타이틀 / 옵션 FPS | 실행 중 최대 WASM |
|---|---|---:|---:|---:|---:|
| HN2 — H2 + Noto | 1280×960 | **30.403 / 3.947초** | **15.504 / 7.740초** | 25.099 / 21.505 | **643,301,376바이트 = 613.5MiB** |
| HN3 — H3 + Noto | 1920×1440 | **11.975 / 10.021초** | **7.620 / 15.749초** | 16.611 / 16.762 | **643,301,376바이트 = 613.5MiB** |

두 최종 실행의 타이틀→옵션→대사→세이브 로드→연습 전투 구간 전체에서 관찰한 최대값이다. 이 시험의 WASM 최대 용량은 H2와 H3가 같았지만, 이를 전체 메모리 비용이 같다는 뜻으로 해석하면 안 된다. H3의 전투 표본은 H2보다 낮았다. 공유 PC의 부하를 통제한 반복 벤치마크가 아니므로 배율만의 정확한 성능 손실률로 제시하지 않는다.

FPS는 `Graphics.update` 120회 완료 시간을 벽시계로 재고 `120 / 초`로 계산했다. HN2/HN3는 장면이 준비된 뒤 첫 로그를 버려 전환 구간을 제외하고 다음 완전한 120회 구간을 사용한다. 각 장면의 단일 짧은 표본이며 장시간 평균·최저 FPS는 아니다. 실행기 설정 로그의 `FPS:60.00`은 목표값이므로 실측값으로 쓰지 않는다.

전투는 일반 플레이로 진행한 조우가 아니다. 동일한 첫 대사를 촬영한 뒤 `local/feedback/phase2-final/saves.zip`의 기존 Save1(167,212바이트)을 게임의 `Scene_File.read_save_data`로 정상 복원하고, 연습 이벤트 `Event_Main.new.battle_process(9035)`를 로컬 명령으로 호출했다. 실제 사용자 저장은 수정하지 않고 격리된 시험 컨텍스트의 복사본을 사용했다. 적 27(카카시맨), 아군 3·4(손오공·피콜로)의 `Scene_Db_Battle` 초기화와 화면 갱신 뒤 **전투 명령 선택 대기 화면**을 측정했다. 공격 애니메이션이나 이펙트가 많은 장면의 FPS는 미측정이다. 근거는 `battle-command.rb`, 각 `runner-log.txt`의 `[phase7-battle-save-loaded]`·`[phase7-battle-ready]`, 실제 `battle.png`다.

WASM 메모리는 관찰한 `WebAssembly.Memory.buffer.byteLength` 중 가장 큰 단일 메모리의 용량을 250ms마다 추적한 최대값이다. 여러 Memory 객체의 합계는 아니다. MiB는 1,048,576바이트이며 앱의 반올림된 `MB` 표시와 구분한다. 브라우저 프로세스 전체·JS 힙·GPU 텍스처 메모리는 포함하지 않는다. 텍스처의 가로·세로 2배/3배는 픽셀 수 4배/9배에 해당하지만 실제 GPU 메모리는 계측하지 않았다.

환경은 Windows HeadlessChrome 158.0.8127.108, SwiftShader 소프트웨어 GPU다. `--mute-audio`를 확인했으며 앱 AudioContext는 동작시켜 오디오 시계 조건을 유지했다(`browser-version.txt`). 실제 iPhone Safari의 FPS·메모리 한도·강제 종료 여부는 검증하지 않았다. 이번 수치만으로 iPhone에 H3를 바로 기본 적용할 근거는 부족하다.

기존 F1S1의 앱 메모리 표시 최대는 약 589MiB였다. HN2/HN3의 약 614MiB는 반올림 표시끼리 약 25MiB 증가한 결과다. 폰트·진단·실행 구간도 달라 순수 Hires 설정만의 증가량으로 단정하지 않는다.

기존 H3 갈무리의 10초 관측창에 들어온 대사 표본은 10.799 FPS, WASM 표시 최대 약 614MiB였고 P12는 18.939 FPS, 약 590MiB였다. 두 구판은 120회 구간이 장면 전환에 걸칠 수 있는 방식이므로 HN2/HN3와 직접 성능 순위를 매기지 않는다. 공유 시험 환경의 부하도 통제하지 못했다. 모든 수치에는 로컬 계측 코드의 실행 비용이 포함된다.

## 타이틀 이미지 글자

타이틀의 네 메뉴 행은 폰트 `draw_text`가 아니라 이미지 글리프를 `blt`하는 경로다. `054_Window_Command.rb:55`의 `output_mozi` 호출과 `009_Share.rb`의 이미지 아틀라스 복사를 확인했다. 원본 셀은 16×24이며 그 안에 16×16 글리프를 Y=8에 붙인다.

H3 갈무리와 HN3 Noto의 커서·배경을 제외한 동일 ROI 160×187, 총 **29,920픽셀에서 RGB 차이 0픽셀**이었다. ‘게’의 잉크 영역은 25×26픽셀, ‘임’은 22×26픽셀로 같았다. 실측 행간 44픽셀은 원본 24픽셀에 화면 배율 1170/640을 적용한 43.875픽셀과 반올림 오차 범위에서 일치한다. 근거: `title-glyph-evidence.json`, 재현 도구 `measure_title_glyphs.py`.

따라서 Noto로 교체해도 이 타이틀 글자의 원본 디테일은 늘지 않는다. 개선하려면 해당 이미지 글리프 또는 타이틀 문자 출력 경로를 별도로 바꿔야 한다. 이번 단계에서는 바꾸지 않았다.

## 글꼴과 용량

로컬 `C:/Windows/Fonts/NotoSansKR-VF.ttf`의 OFL 메타데이터를 확인했다. 가변 폰트도 브라우저 FreeType에서 실제 래스터 프로브를 통과했다. 다만 기본 `wght`가 100(Thin)이어서 비교용은 fontTools로 정적 **Regular 400**을 만들었다. ‘가변 폰트 미지원’으로 판단한 것이 아니다.

| 파일 | 바이트 | MiB |
|---|---:|---:|
| 기존 Galmuri11 | 5,376,428 | 5.13 |
| Noto 가변 원본 | 10,415,532 | 9.93 |
| Noto 정적 Regular 400 | 6,225,324 | 5.94 |
| Galmuri 대비 정적 Noto 증가량 | 848,896 | 0.81 |

두 글꼴 모두 한글 완성형 11,172자를 포함한다. 모든 기존 별칭과 `Galmuri11`의 치환 목적지를 직접 `Noto Sans KR`로 바꿨다. 치환이 한 단계만 적용되므로 별칭을 Galmuri를 거쳐 연결하면 안 된다. 기존 Web_Font 로그의 ‘Galmuri’ 문자열은 요청 별칭이며 실제 파일은 Noto다. 전체 ZIP CRC 검사 후 `font-evidence.json`, `hn-evidence.json`에 폰트 이름·축·별칭·해시를 기록했다. 게임이 지정하는 굵게·기울임 등은 그대로 유지했다.

약 442MB 묶음에 추가되는 0.81MiB만을 이유로 서브셋을 먼저 도입할 필요는 작다. 추후 다운로드·초기화 비용이 문제라면 한글·일본어·기호·사용자 입력까지 문자 범위를 조사한 뒤 서브셋할 수 있다. 실제 배포 시 OFL 전문과 저작권 고지를 함께 포함해야 한다. 이번 폰트 바이너리는 모두 `local/` 안의 복사본이다.

P12는 실제 래스터의 알파값이 0/255 두 값뿐이고 중간 알파 픽셀 0임을 확인했다. 다만 작은 본문이 작고 굵게 뭉쳐 보여 고해상도 Noto보다 우선할 이유를 찾지 못했다. P12를 가져온 뒤 촬영 진행 중 ASCII 폰트 이름 정규화로 번들을 다시 만든 이력은 `p-evidence.json`, `p-evidence-before-ascii.json`에 남겼다. P12 입력 버전은 작업 순서에 따른 추정이며 가져온 파일 해시를 직접 확인하지 못했다. 최종 판단은 보존된 실제 캡처에 한정한다. 다른 P 후보 촬영은 사용자 지시로 중단했다.

## 실제 배포에 필요한 후속 변경

이번 단계에는 적용하지 않았으며 다음 검토 대상으로 남긴다.

1. `app/src/bundle.ts`와 `tools/phase1_build.py`에 같은 Hires 설정·Noto 별칭·파일 구성을 적용한다. `app/src/import.worker.ts`의 폰트 자산과 라이선스도 함께 바꾼다.
2. `patches/font.rb`의 기본 폰트와 프로브·로그를 Noto 기준으로 정리하고 게임의 굵기·크기·문자 폭을 더 많은 창에서 검사한다.
3. 실제 iPhone의 DPR·세로/가로·메모리에 맞춰 내부 렌더 크기와 캔버스 표시를 맞춘다. 기존 에뮬레이션에서 확인한 DPR 경로도 실기기에서 점검한다.
4. 글꼴 파일과 `mkxp.json`은 묶음 안에 들어 있으므로 **기존 사용자 묶음은 다시 만들고 다시 가져와야 한다.** 앱 업데이트만으로 저장된 `.mkxpz`가 바뀌지 않는다. 세이브는 별도 백업 후 유지·복원을 검증해야 한다.
5. 타이틀 메뉴는 별도의 이미지 글자 개선이 필요하다. Hires만으로 원본 이미지의 획 정보를 새로 만들 수 없다.

## 검증과 제한

- 기존 앱 시험 9개 파일 **64개 통과**, 형 검사 통과, Python 시험 **14개 통과**. 로그: `unit-tests.txt`, `typecheck.txt`, `python-tests.txt`, `check-exit-codes.json`. 이후 배포 코드 변경은 없다.
- HN2/HN3 번들 전체 ZIP CRC 검사 통과. F2의 폰트·게임 스크립트 및 1,248개 기존 항목을 보존했다. 원본/F2/B0/H2/H3 보호 대상 해시는 작업 전후 동일하다(`hn-evidence.json`).
- 초기 H2 계측의 RGSS2 미지원 `outline=` 호출은 지원 여부 검사로 고쳤다. 다른 재시도의 WASM `memory access out of bounds`, OPFS 준비 시간 초과는 별도 실패 폴더에 보존했으며 원인은 확정하지 않았다.
- 첫 HN3의 전투 명령은 Ruby WASI가 보지 못하는 외부 `/tmp` 경로 때문에 시간 초과였다. `/Save`로 교정한 뒤 `File.delete`가 EIO를 내어, 최종 코드는 메모리 플래그로 1회 실행을 보장한다. 실패본은 `HN3-file-hook-timeout/`, `HN2-delete-hook-error/`에 보존했다.
- 오프닝 직후 직접 전투에 진입한 시험은 공통 이벤트38의 `$cha_defeat_num[24] >= 50`에서 nil 비교 예외가 발생했다. `HN3-practice-init-error/`에 보존했다. 기존 초반 세이브를 정상 로드하면 게임 자체 `set_start_val(1)`이 필요한 값을 초기화한다. 이 경로로 최종 HN2/HN3 전투 진입과 FPS를 확인했다.
- 전체 게임 창, 장시간 전투, 실제 iPhone/PWA, Bluetooth 패드는 이번 비교 범위에서 검증하지 않았다.

최종 `verify_compare2.py`는 **PASS, 오류 0**이다(`final-verification.json`). 5개 비교 조합의 원본 이미지·DPR·캔버스·실행 기록과 HN2/HN3의 전투·완전 FPS 구간·최대 메모리 및 비교판 3장을 검사했다. 초기 F1S1/H3/P12의 계측 방식 차이에 관한 경고는 위에 명시했다.

`git ls-files local` 결과는 비어 있고 번들·화면·`app/dist`의 ignore를 확인했다(`final-scope-audit.json`). 외부의 `AGENTS.md`, `tasks/phase7.md`, `tools/mem-probe.mjs`, `.claude/`, `docs/superpowers/` 변경은 보존했다. 이번 단계의 저장소 문서 변경은 이 보고서와 `PROGRESS.md`다. 커밋·푸시·배포·원본 EXE/DLL 실행은 하지 않았으며 phase7에서 멈춘다.
