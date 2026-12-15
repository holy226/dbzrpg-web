# QA6 — 앱 전환 후 소리 복구

`tasks/qa6.md`의 코드 점검·복구 보강·Chrome 자동 시험을 완료했다. 커밋은 지휘자에게 맡기고 이 단계에서 멈춘다. iPhone Safari/PWA 실기기 청음 성공을 주장하지 않는다.

## 원인 점검과 변경

- 기존 `app/src/audio.ts`는 표준/접두사 AudioContext 생성자를 감싸 여러 컨텍스트를 추적하고, `visibilitychange`·`pageshow`·`focus`·`pointerdown`·`touchstart`에서 복구했다. `suspended`와 `interrupted`를 재개 대상으로 판정했지만, `statechange`는 닫힌 객체 제거만 처리했다. 키보드·물리 패드 입력 시 복구와 실패 안내가 없었다.
- `keydown` capture 복구와 `statechange`의 suspended/interrupted 복구를 추가했다. running/closed 변경은 안내를 갱신한다. `pagehide` 동안 자동 재개를 억제하고 `pageshow`에서 다시 시도한다. 문서가 숨겨져 있거나 아직 최초 활성화 전이면 자동 재개하지 않는다.
- 가상/물리 패드는 `controls.ts`의 polling → `InputMux` → `GameRunner.input()`으로 전달된다. 버튼·축의 눌림 전환마다 모든 컨텍스트의 재개를 시도하도록 `runner.ts`를 보강했다. 누른 채 매 프레임 재시도하는 방식은 아니다. 키보드와 포인터는 문서 capture 단계에서 직접 재개한다.
- Promise 거절 후 다음 입력에서 재시도하며, 미완료 Promise도 다음 재시도를 막지 않는다. 800ms 후 상태를 확인하므로 미완료인 경우에도 작은 「소리 켜기 — 탭」 안내가 나온다. 실제 running 복귀·컨텍스트 닫힘·사용자 음소거 때 안내를 갱신한다. 버튼은 직접 재개를 호출하며 세로·가로 화면 위쪽에 표시된다.
- 실행기는 매 프레임 `resume()` 반환값을 버린다. 거절 흉내 시험에서 이 경로의 미처리 Promise 오류를 발견했다. 생성자에서 감싼 resume에 거절 처리기를 붙여 미처리 오류를 막되 원래 Promise의 성공/실패 결과는 호출자에게 그대로 돌려준다.
- 사용자 음소거는 자동 복귀·입력·실행기의 직접 resume보다 우선한다. 음소거 전에 시작한 재개가 늦게 완료되는 경우 다시 suspend하는 기존 보호도 유지한다.

## 실행기와 장치 경로

`app/public/runner/mkxp-z_libretro.js`에서 `_emscripten_create_audio_context`가 `window.AudioContext || window.webkitAudioContext`로 생성한 객체를 `EmAudio` 클로저에 보관하는 것을 확인했다. 해당 생성 전에 `trackAudio()`를 설치하므로 이 경로의 복수 객체도 추적한다. 같은 생성자 별칭은 래퍼를 공유하고, 서로 다른 생성자는 각각 감싼다. 닫힌 객체는 추적에서 제거한다.

실제 실행 로그는 RetroArch의 threaded AudioWorklet 드라이버, 96000Hz 장치와 기존 컨텍스트 재사용을 기록했다(`local/feedback/qa6/initial.json`). mkxp-z의 읽기 전용 소스 `D:/격신프리저2/rpg-web/local/runner-src/mkxp-z/src/eventthread.cpp:627`에는 SDL 백그라운드 이벤트의 `alc.DevicePause`와 전경 이벤트의 `alc.DeviceResume` 경로가 있다. 브라우저 JS에서 사용할 별도 OpenAL/SDL 장치 재개 API는 이번 점검에서 확인하지 못했다. WASM 내부 함수나 스레드 경계를 직접 호출하는 우회는 추가하지 않았다. 검증한 것은 실제 웹 출력 컨텍스트의 재개와 시계 진행이며 OpenAL 장치 강제 재시작이나 실제 iOS SDL 이벤트 전달 성공은 미확인이다.

## 자동 시험과 증거

증거는 모두 `local/feedback/qa6/`에 있다. 재현 도구는 `tools/qa6-harness.mjs`이며 포트 8827의 프로덕션 빌드를 공유 CDP `http://127.0.0.1:9222`의 독립 context에서 시험한다. 원본 번들은 읽기 전용으로 가져오고 현재 앱의 기존 자동 이전을 거친다. `chrome-command.txt`에서 `--mute-audio`를 확인한 후 시작하며 공용 브라우저의 소리 설정을 바꾸지 않는다.

| 검증 | 결과·증거 |
|---|---|
| 신규 회귀 시험을 수정 전에 실행 | 기존 11시험 통과, 신규 3시험 실패: `tests-red.txt` |
| 실행기 직접 resume 거절 재현 | 미처리 오류 1건: `direct-resume-red.txt` |
| 최종 전체 앱 시험 | 23파일 169시험 통과, 미처리 오류 없음: `unit-final.txt` |
| TypeScript 형 검사·빌드 | 통과: `typecheck-final.txt`, `build-final.txt` |
| 실제 게임 최초 출력 컨텍스트·추가 컨텍스트 | 복수 실제 AudioContext running 및 currentTime 증가 |
| visibilitychange/pageshow/focus | 각 이벤트 뒤 모든 컨텍스트 running 및 currentTime 증가 |
| hidden→visible, pagehide→pageshow | 숨김 중 suspended 유지, 복귀 뒤 running 및 currentTime 증가 |
| 실제 터치·키보드·모의 게임패드 입력 | 각 입력 후 두 컨텍스트 running 및 currentTime 증가 |
| 실패 안내·탭·미완료 Promise 뒤 다음 입력 | 안내 표시, 탭/다음 키로 복구, running 후 안내 숨김 |
| 사용자 음소거 | 키 입력·focus 후 suspended 유지 및 안내 숨김, 해제 후 시계 진행 |

최종 브라우저 결과는 **13항목 통과, 페이지 오류 0건**이다. 재개 후 250ms 간격 측정에서 각 컨텍스트 시계가 최소 **0.24초** 증가했다. `browser-result.json`, `summary.json`, `events.json`, `browser-run.txt`에 결과와 상태·재개 호출 순서가 있다. 추가 컨텍스트에는 gain 0의 oscillator를 연결했다. 실행기 자체 컨텍스트는 실제 게임에서 생성된 객체다. currentTime 증가는 처리 시간 진행을 의미하며 스피커 파형이나 실제 청음을 검증한 것은 아니다.

실행기의 프레임별 자동 resume이 입력 시험을 대신 통과시키지 못하도록, 최종 하네스는 중단 시험 시작 뒤 blob 실행기에서 직접 온 resume을 억제했다. 앱 경로의 resume은 실제 네이티브 메서드를 호출한다. 자동 resume을 허용한 첫 통과 결과도 `browser-result-first-pass.json`에 보존했다. 최종 `events.json`은 실행기/앱 호출을 구별한다.

`hint-portrait.png`(390×844), `hint-landscape.png`(844×390), `recovered.png`를 직접 열어 작은 안내 표시와 복구 뒤 사라짐을 확인했다. 가로 안내 버튼은 화면 안 경계 검사도 통과했다. 초기 하네스는 활성 포인터 없는 합성 pointerdown의 캡처 오류와 실행기 resume 거절 미처리 오류로 실패했다(`browser-failure-initial.txt`, `browser-run-initial.txt`). 합성 이벤트를 실제 Playwright 터치로 바꾸고 제품의 거절 처리를 보강한 뒤 최종 시험을 다시 수행했다. 최초 `npm` 호출의 PowerShell 실행 정책 문제는 `npm.cmd`로 실행해 해결했다.

## 한계와 인계

Chrome에서 `interrupted`를 네이티브 상태로 만들 수 없어 해당 상태 전이·거절·미완료는 단위 시험 대역 및 브라우저 resume 제어로 검증했다. visibility/page 이벤트도 브라우저 안에서 모사했으며 실제 iPhone 앱 전환·전화·Siri·Safari/PWA 복귀, Bluetooth 8BitDo와 사용자 제스처 제한은 실기기 재확인이 필요하다. 모의 Gamepad API는 실제 polling→InputMux→runner 경로를 통과하지만 물리 연결 시험은 아니다.

Ruby 패치와 DISPLAY_PROFILE 변경은 없으므로 이번 변경에 따른 번들 이전은 필요 없다. 게임 자료는 local 아래에만 두고 커밋하지 않는다. `git ls-files local`은 비어 있으며 local 및 app/dist ignore와 `git diff --check`를 확인했다. 기존 미추적 `docs/superpowers/`, `tasks/qa6.md`는 보존했다. Game.exe/DLL 실행·npm install·커밋·push·계정 생성·배포는 하지 않았다. 시험 context와 8827 서버는 종료하고 공유 Chrome은 유지한다.
