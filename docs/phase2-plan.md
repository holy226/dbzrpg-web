# phase2 구현 계획

목표: `tasks/phase2.md`에 따라 사용자 파일로 오프라인 PWA를 구성한다. 파일 변환은 Worker, 보관은 OPFS/IndexedDB, 실행은 시연과 같은 Nostalgist 0.20.2 설정을 사용한다.

- [x] ZIP/ZipCrypto/CRC·Marshal·RGSSAD·키 대응·저장 경로 시험을 먼저 실행하고 구현한다.
- [x] 원본 ZIP 리소스와 한국어 패치의 Game.rgss2a/INI를 조합하고 phase1 패치를 JS로 옮긴다. 입력은 항목 단위, 출력은 조각으로 처리한다.
- [x] 한국어 UI, 터치 패드, 게임패드, 저장 백업/복원과 영속 저장을 연결한다.
- [x] 상대 경로 빌드와 단일 서비스워커의 캐시/격리 헤더를 구현한다. 라이선스 원문을 확인한다.
- [ ] 단위 시험·타입 검사·빌드 후 CDP에서 390×844 터치, 재실행, 오프라인, 실제 암호 ZIP을 시험한다.
- [x] 물음표의 실제 문자 코드를 분석하고 보정한다. PROGRESS/REPORT에 증거와 미확인 항목을 기록하고 멈춘다.

파일 책임: archive.ts(ZIP/RGSSAD), marshal.ts(Scripts), bundle.ts(패치와 출력), storage.ts(OPFS/IDB), controls.ts(입력), runner.ts(실행기), main.ts(UI), sw.js(오프라인/격리).

검토 초점: 잘못된 암호/CRC, 경로 이탈/대소문자 충돌, 변환 실패 때 기존 게임 보존, 포커스 상실 때 입력 해제, 공간 부족과 Safari 메모리. 커밋·설치·배포 없이 사용자 지정 작업 폴더에서 수행한다.

정상 암호 ZIP 전체 시험은 KO_PATCH_PW 미주입으로 남아 있다. Chrome 오프라인 저장 복원은 REPORT-phase2.md와 local/feedback/phase2-lifecycle/에 기록했다. 별도 코드 검토에서 나온 Important 3건(없는 syncfs, 복원 후 덮어쓰기, SW 구 캐시 삭제)을 수정하고 회귀 시험을 통과했다.
