# QA3 — 글자·숫자 간격·창 경계 조사

2026-12-16, integrate2 작업 폴더와 포트 8824에서 수행했다. 커밋은 하지 않았다. **번들 이전 필요. DISPLAY_PROFILE은 noto-h2-v3로 유지했다.**

## 구현과 실제 판정

새 `patches/text_refinements.rb`를 앱·Python 빌더 preload의 마지막에 등록했다.

- 숫자: 같은 비트맵·행·시트에서 이어지는 16px/8px 칸을 한 문자열로 오른쪽 정렬한다. 전체 칸의 오른쪽 끝을 유지한다. 다른 blt·draw_text·fill_rect·지우기는 묶음을 끊는다. 실제 코어에서 `80` 내부 빈 열은 **9px → 1px**였다. 상태 HP/KI·능력치·필살기 소모량 `80`, `59`, `17`, `25`의 개선을 캡처로 확인했다. 작은 8px 두 행도 실제 픽셀의 존재·폭·간격과 오른쪽 끝을 검사했다.
- 한자: 불투명 카드 한자만 Noto 36px의 font.bold=true로 그린다. `神`의 표시 픽셀은 **317 → 451개**였다. 24자 각각 32×32 경계·Font 복원·opacity 0/96·대상 외 영역·dispose/Cache.clear/GC 재읽기를 검사했다. 반투명은 원본 blt를 보존한다.
- 카드 글자: `output_mozi → $tec_mozi.change_tone → blt`의 픽셀별 재착색이 Hires 글자를 저해상도로 되돌리는 것을 찾았다. 매핑된 `$tec_mozi` 문자 조합만 Noto로 재착색한다. 원본이 공백으로 쓰는 시트 바깥 `(0,48)`도 빈 칸으로 보존한다. 같은 시험의 set_pixel 호출은 **65 → 0회**였다. 카드 이름·수량·無限 개선을 확인했다. 다른 그림이나 추가 그리기로 수정된 조합은 기존 경로로 보내고 새 픽셀 보존도 검사했다.
- 로그: 정상 WP_FRAME·WP_RESET은 성능 내부 값만 갱신하고 최근 400줄에 추가하지 않는다. 잘못된 패킷·오류는 남긴다. 450개 샘플 뒤에도 이전 오류가 남는 시험을 먼저 실패시킨 뒤 통과시켰다. FPS와 성능 제안용 수집은 유지한다.

## 경로 목록과 남은 범위

원본 대조와 우선순위는 `local/feedback/qa3/routes.json`, `source-numbers.png`, `source-cards.png`, `source-menu.png`에 있다.

| 경로 | 결과 |
|---|---|
| 카드·상점 문자 조합의 change_tone | Noto 재착색으로 Hires 보존. 이름·수량·無限 개선 |
| 상태·필살기·전투 상태 숫자 Bitmap.blt | 16px와 작은 8px 숫자 묶음 조판 |
| 필드·상태·카드·전투 유파 한자 Bitmap.blt | 굵기 보정 |
| 전투 명령·결과·데미지 효과 숫자 | 기존 image_text.rb의 Noto 경로를 화면으로 확인. 효과 행의 색·외곽선 유지 |
| 스카우터 HP Sprite.bitmap/src_rect | 기존 Noto 시트 사용. 별도 Sprite 사이 16px 간격은 남음 |
| 카드 시트 주황색 행·부분 영역·반투명·직접 Sprite 한자 | 기존 경로 유지. 모든 특수 연출의 실제 출현은 이번 순회에서 확인하지 못함 |

도트 얼굴·카드 테두리·용구슬·커서는 그림이며 이번 문자 교체 대상이 아니다. 게임 전체의 거친 글자가 모두 사라졌다고 판정하지 않는다.

## 첫 글자 경계

실제 창 contents의 모든 텍스트 호출을 수집했다. 동일 Font로 첫 글자를 여백 안에 그려 알파 픽셀의 최소 좌표를 측정하고, 가운데·오른쪽 정렬의 폭과 축소를 반영해 내용 경계에 대조했다. 경계 부근 이미지 blt는 원본 첫 16px 칸의 알파 픽셀을 조사했다. 경계에 닿음과 경계 밖으로 나감은 별도로 기록했다.

전후 24장 모두 clipped=0이었다. 가운데 정렬 이름창 8칸, 얼굴 옆 x=112의 대화, 선택지, 전투 메시지, y=-2 이미지 결과 문장도 조사했다. touch=true에는 커서·장식과 경계에 닿는 글리프가 포함되므로 잘림으로 단정하지 않았다.

**사용자가 보고한 첫 글자 잘림은 이번 조건에서도 재현하지 못했다. 해결한 것으로 판정하지 않는다.** 왼쪽·위쪽만 검사했다. `*-scroll.png`는 Window_BattleMessage에 6행을 추가한 계측 화면으로 실제 화면에는 4행이 표시된다. 자연 플레이의 스크롤 전환 전체를 재현한 증거가 아니다. 모든 이벤트·모든 글자의 픽셀을 포괄하는 증명도 아니다.

## 실행·시험 증거

모든 증거는 `local/feedback/qa3/`에 있다.

- 공유 Chrome의 --mute-audio를 확인하고 독립 context를 만들었다가 종료했다. 실제 WASM 코어와 원본 번들·Save1 복사본을 사용했다.
- 캔버스 원본 **1280×960 PNG 24장**: before/after의 field, status, cards, shop, face, choices, name, scroll, battle, scouter, damage, result. 비교는 compare-status/cards/battle/scouter/face.png다.
- result.json: 완료, 페이지 오류 0, Save1·설정 SHA256 실행 전후 동일. fixture.json: 원본 번들·세이브 ZIP 해시 보존. 불일치하면 하네스도 실패한다.
- console.txt: 숫자·한자·재착색 수치, 화면별 QA3_WINDOWS, QA3_LIFETIME passed=24, SA_DONE. diagnostic.txt: 마지막 진단 버퍼. 픽셀 계측의 코어 경고가 많아 주요 판정은 별도 콘솔 증거에도 보존했다.
- **node tools/verify-qa3.mjs 통과**: assertions.json. 24장·배율·창 경계·이름 8칸·코어 검사·24자 수명·무음·세이브·원본을 대조한다.
- 앱 **21파일 157시험 통과**: unit-final.txt. 타입 검사·빌드 종료 코드 0: typecheck-final.txt, build-final.txt. Python **24시험 통과**: python-final.txt.
- 독립 읽기 전용 검토에서 재착색 범위, 숫자 묶음 무효화, 이름창 검사 누락, 세이브 실패 처리를 지적했다. 수정 후 재검토에서 잔여 Important는 없었고 수정본으로 실제 실행을 다시 완료했다.

자연 플레이 완주 시험은 아니다. 비교를 위해 메모리의 카드·적·데미지를 고정하고 전투 준비 공통 이벤트는 계측에서 제외했다. 데미지는 실제 output_battle_damage를 준비한 창에 호출했고 전투 애니메이션 전체를 재생한 증거는 아니다. 얼굴 옆 대화는 실제 캐릭터 얼굴 그림과 Window_Message 배치에 시험 문구를 넣었다. 선택지도 경계 시험 문구다. 대용량 자동 이전, iPhone Safari/PWA 오프라인, Bluetooth 게임패드, 장시간 플레이는 이번 시험 범위 밖이다.

재현: npm.cmd run build --prefix app → python tools/qa3-prepare.py → PORT=8824의 python tools/serve-phase2.py → node tools/qa3-harness.mjs → node tools/verify-qa3.mjs → python tools/qa3-crop.py. npm install은 하지 않는다.

## 실패·인계

해제된 이전 Field_Main 선택은 failed-fixture/, 결과창 생성 누락은 failed-result-setup/에 보존했다. PowerShell 인코딩으로 손상된 시험 문자열은 직접 수정했다. 동기 공통 이벤트 대기로 준비가 멈춘 시험은 전투 준비 이벤트를 제외하는 계측으로 바꾸었으며 위에 제한을 명시했다. 새 preload로 실패한 기존 배열 기대값도 새 순서로 갱신했다.

Git 추적 게임 자료와 배포물 내 게임 번들은 0개다. 게임 EXE/DLL 실행, push·배포·계정 생성·결제는 하지 않았다. 최종 범위와 정리는 scope-audit.json에 기록한다. 지휘자 검토용 미커밋 상태로 남기고 다음 단계는 진행하지 않는다.
