# 개인 오프라인 플레이어

게임 원본과 한국어화 데이터는 포함하지 않는다. 파일은 브라우저 안에서만 변환하고 OPFS(불가하면 IndexedDB)에 저장한다. 암호는 보관하지 않는다.

```powershell
cd app
npm.cmd run dev
npm.cmd test
npm.cmd run typecheck
npm.cmd run build
```

설치된 패키지만 사용한다. Vite 개발 서버는 8792번이다. 빌드는 상대 경로를 사용하므로 `dist/`를 `/dbzrpg/` 같은 정적 사이트 하위 경로에 둘 수 있다. 로컬 검증은 저장소 루트에서 `python tools/serve-phase2.py`를 실행하고 `http://127.0.0.1:8794/dbzrpg/`를 연다. 배포는 하지 않는다.

실행기는 제공 파일을 `public/runner/`에 복사했다. 교체할 때는 로컬 실행기의 JS/WASM을 함께 복사하고 라이선스 고지도 검토해야 한다. 단일 서비스워커가 COOP/COEP와 빌드 앱 전체 캐시를 담당한다. 새 버전은 기존 앱 창을 모두 닫은 뒤 활성화된다. 게임과 세이브는 서비스워커 캐시와 분리된다.

실제 아이폰에서는 Safari로 열고 오프라인 준비 완료를 기다린 뒤 공유 → 홈 화면에 추가를 누른다. 게임 시작은 소리를 위한 터치가 필요하다. 소리가 잠기면 소리 켜기나 가상 패드를 다시 누른다. 홈 화면 아이콘 제거·사이트 데이터 삭제까지 데이터 보존을 보장하지 않으므로 세이브 ZIP을 별도로 보관한다.

## 입력 대응

코어 `src/input/input-retro.cpp`의 실제 RGSS 대응을 기준으로 했다. 8BitDo는 Gamepad API `mapping=standard` 모드로 연결한다. 아래의 물리 버튼 번호는 글자 인쇄가 아닌 표준 위치다. 비표준 모드는 추측해 매핑하지 않고 안내를 표시한다.

| 가상 패드 | RGSS2 | RetroPad | 키보드 | 표준 Gamepad API |
|---|---|---|---|---|
| A 결정 | C | A | z | 0 (아래쪽) |
| B 취소 | B | B | x | 1 (오른쪽) |
| C 고속/정렬 | A | X | Shift | 3 (위쪽) |
| X 메뉴 | X | Y | a | 2 (왼쪽) |
| Y | Y | L3 | s | 10 |
| Z | Z | R3 | d | 11 |
| L | L | L | q | 4 |
| R | R | R | w | 5 |
| 시작 | Alt | Start | Alt | 9 |
| 십자 | 방향 | 방향 | 방향키 | 12–15, 왼쪽 스틱 축 0/1 |
| 물리 L2/R2 | Ctrl/Shift | L2/R2 | Ctrl/오른쪽 Shift | 6/7 |

기본 RetroArch 물리 패드 바인딩은 비우고 앱의 Gamepad API 경로로 통일했다. 가상 패드와 물리 패드는 입력원별로 합쳐 마지막 입력원이 해제할 때 키를 뗀다. 빠른 탭은 최소 80ms를 전달하고 포커스 상실 때 해제한다.

## 구현과 시험

- `archive.ts`: 중앙 디렉터리, UTF-8/Shift_JIS 경로, Unicode Path 확장, ZipCrypto, deflate/CRC, RGSSAD, ZIP_STORED 조각 출력.
- `bundle.ts`: phase1의 4개 DLL 스크립트 교체, Main 앞 글꼴 패치, 2개 preload, 저장 식별자 유지.
- `import.worker.ts`: 133MB 패치 archive는 OPFS 임시 파일로 스트리밍 해제한다. 출력은 1MiB 단위로 쓰고 마지막에 활성 게임을 교체한다.
- `storage.ts`: 게임 임시 기록/교체, OPFS/IndexedDB, 세이브 백업 경로 제한.
- `runner.ts`: 시연 설정, OPFS 마운트, WasmFS 저장, 복원 중 이전 세이브 덮어쓰기 방지.
- `tools/test-phase2-storage.mjs`, `tools/test-phase2-sw.mjs`: 실제 Chrome 저장과 서비스워커 갱신 시험.
- `tools/harness-phase2.mjs`: 390×844 터치, 실제 파일 선택, 게임/오프라인 시험. `--zips`는 `KO_PATCH_PW` 환경변수만 사용한다. `--local-patch`는 암호가 없는 별도 시험 ZIP으로 변환 로직을 검증하며 원래 암호 ZIP 시험을 대체하지 않는다.

ZIP64/분할 ZIP/AES 암호 ZIP은 지원하지 않는다. 제공된 패치 ZIP은 ZipCrypto+deflate 형식이다. 게임자료를 `public/`나 `dist/`에 복사하지 않는다. 라이선스는 `public/licenses/NOTICE.txt`를 참고한다.

## 아이폰 검은 화면 진단 (phase3)

준비 화면에는 현재 단계와 오류를 표시한다. 플레이 중에는 작은 「진단」 버튼으로 단계·오류·최근 400줄을 열고 「복사」로 전달한다. 자동 복사가 거절되면 기록을 선택하고 길게 눌러 복사한다. 일부 최근 기록은 기기 localStorage에도 남긴다. 자동 전송은 하지 않는다.

별도 워커에서 OPFS 동기 핸들의 쓰기·flush·읽기를 시험한다. 실패하거나 5초 안에 응답하지 않으면 게임 전체를 메모리에 읽는 방식으로 전환한다. 세이브는 기존 저장소에서 읽고 주기적으로 돌려쓴다. 이 방식은 약 421MiB의 게임과 WASM 메모리가 함께 필요하므로 아이폰에서 메모리 부족까지 해결한다고 보장하지 않는다.

실행기 JS의 `PlatformEmscriptenDoSetWakeLock`에는 권한 요청 Promise의 거절을 진단 출력으로 바꾸는 보정이 있다. `request("screen")`의 거절을 catch해 `err`에 남기고 null을 반환하며, 해제 때 `sentinel?.release()`로 처리한다. 실행기 파일을 교체할 때 이 보정을 유지해야 한다. `runner-wakelock.test.mjs`가 실제 제공 JS의 해당 함수를 실행해 회귀를 검사한다.

## 플레이 화면과 로딩 (phase4)

게임 시작부터 제목·상태·안내를 숨긴다. 세로는 안전 영역 안에서 폭을 채우고 큰 패드를 아래에, 가로는 높이를 채운 4:3 화면 양옆에 패드를 둔다. 공간이 좁으면 반투명 패드가 화면 가장자리에 겹친다. 저장 관리·소리·진단은 작은 버튼으로 연다. `100dvh`, safe-area와 `image-rendering:pixelated`를 사용하며 manifest는 `orientation:any`다.

제공 WasmFS의 게임 읽기는 동기 핸들 대신 읽기 전용 Blob 경로를 사용한다. `npm run build`는 `scripts/opfs-read-cache.mjs`로 이 함수에 64KiB × 8블록 LRU 캐시를 삽입한 뒤 서비스워커 해시를 계산한다. 전체 게임을 메모리에 복사하지 않는다. 캐시는 Blob 객체별 내용을 구분하고 모든 Blob을 합쳐 JS 실행 문맥당 최대 512KiB를 보관한다. 큰 요청·블록 경계 요청·작은 파일은 원래 읽기를 사용하며 세이브 쓰기 경로는 변경하지 않는다. 생성 JS 구조가 바뀌면 빌드가 실패하므로 삽입 위치를 재검토한다. `npm run dev`에는 이 빌드 후처리가 적용되지 않는다.

측정과 스크린숏은 `REPORT-phase4.md`, 재현 스크립트는 `local/feedback/phase4/`를 참고한다. 아이폰의 실제 개선 폭과 홈 화면 앱 회전은 실기기 재확인이 필요하다.
