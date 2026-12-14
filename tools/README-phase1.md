# phase1 도구

프로젝트 루트에서 Python 3.11 이상으로 실행한다. 묶음 생성에는 외부 Python 패키지가 필요 없다. 전체 검증의 글꼴 회귀 시험은 Pillow가 필요하다(현재 환경에는 이미 설치되어 있다). 인터넷 설치가 필요하면 Claude에게 요청한다.

```powershell
python tools/phase1_build.py
python tools/phase1_verify.py
```

기본 입력은 `local/game/DragonBallZ_RPG_Ver1.072`와 `local/kopatch`이다.
출력은 `local/runner/aeth/aetherion.mkxpz`이며 같은 경로의 기존 시험 묶음을 교체한다.
`--game`, `--kopatch`, `--output`으로 경로를 지정할 수 있다. 입력은 프로젝트 안의 local에 둔다.
`dbzrpg-ko.mkxpz`와 `orig-jp.mkxpz`, 입력 폴더 내부, local 밖을 출력으로 지정할 수 없다.
이 도구는 개인 기기 시험용이며 게임을 포함한 배포물을 만드는 용도가 아니다.

동작:

1. 원본 Audio/Graphics/Fonts/Data를 읽고 실행 파일·DLL을 제외한다.
2. 한글판 Game.rgss2a를 바이트 그대로 포함한다.
3. 그 안의 Scripts.rvdata만 복호화하고 4개 스크립트를 우리가 작성한 패치로 바꾼다.
4. Main 직전 글꼴 패치를 삽입하고 Data/ScriptsWeb.rvdata로 쓴다.
5. 생성한 UTF-8 Game.ini에서 Scripts 경로와 안정적인 ASCII 제목을 지정한다.
6. mkxp.json과 Galmuri11 및 OFL을 추가하고 스트림 방식의 무압축 ZIP으로 쓴다.
7. 임시 묶음의 CRC, 변경하지 않은 스크립트, 입력 해시를 검사한 뒤 시험 묶음을 교체한다.

실패하면 `.building.mkxpz`가 남을 수 있다. 원인을 확인하고 해당 임시 파일만 지운 뒤 다시 실행한다.
`local/logs/phase1-build.json`, `phase1-tests.txt`, `phase1-verification.json`이 증거다.
검증 도구는 게임·루비 실행이나 화면·저장·소리 검증을 대신하지 않는다.

브라우저 JS 이식: RGSSAD v1의 uint32 키 갱신/XOR, Marshal 배열·정수·바이트열·참조·문자열 속성,
zlib inflate/deflate, 마지막 ZIP_STORED 쓰기를 동일하게 구현한다. Marshal을 JSON으로 바꾸거나
원본 코드에 정규식 치환을 하지 않는다. 패치 원문은 UTF-8 정적 자원으로 제공한다.
현재 도구는 폴더 입력을 받는다. iPhone의 원본 ZIP 선택·암호가 있는 한글 패치 해제는 별도 단계다.

2회차 보완: 글꼴 대체 대상은 SFNT 별칭이 아닌 FreeType family `Galmuri11`이다.
`test_phase1_font.py`는 Pillow/FreeType으로 실제 family와 크기별 래스터 생성을 검사한다.
코어 시작 패치도 별칭·크기·bold/italic의 실제 draw_text를 검사하며, 브라우저 결과는 별도로 받아야 한다.

인코딩 보완: patches/encoding.rb는 Web/encoding.rb로 묶어 preload로 실행한다. Ruby 1.8 구문 호환을 유지하면서 Marshal.load/restore의 유효한 UTF-8 문자열 태그를 보정한다. 실제 게임 시험은 별도로 필요하다.

최근 호환 보완:

- encoding.rb는 Marshal 데이터와 $RGSS_SCRIPTS의 평가 소스 태그를 모두 UTF-8로 맞춘다. 소스 바이트/줄 번호는 바꾸지 않는다. 데이터 객체를 다시 바꾸는 것만으로는 바이너리 리터럴 충돌을 해결할 수 없다.
- legacy_numeric.rb는 Numeric의 prec_i/prec_f를 to_i/to_f로 복원한다. 게임의 이동 후 조우 계산과 다른 숫자 변환 호출을 공통 처리한다.
- tools/harness.mjs는 HARNESS_CDP_URL이 있으면 시험 전용 Chrome에 연결한다. HARNESS_INTERACTIVE=1을 TTY 세션에서 사용하면 초기 steps 실행 후 줄마다 JSON 동작/동작 배열을 입력할 수 있다. quit으로 마친다. 입력은 console.txt의 step 레코드로 저장된다.
- 각 시험은 별도 브라우저 컨텍스트를 사용하고 끝나면 그 컨텍스트를 닫는다. 연결 대상은 시험 전용 브라우저여야 한다.
