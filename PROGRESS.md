# 진행 기록

## phase0 — 2026-12-15

- using-superpowers와 verification-before-completion 스킬을 적용했다.
- 기존 .gitignore를 유지하고 게임 자료 및 대용량 산출물 제외를 git check-ignore로 확인했다.
- tools/phase0_extract.py로 local/game/에 원본 파일 1,250개를 추출했다. 일본어 이름 판독, CRC 검사, 추출 후 바이트 비교를 수행했다. Game.rgss2a는 원래 위치에 유지했다.
- 증거: local/logs/phase0-extraction.json, local/logs/phase0-environment.json.
- mkxp-z libretro Emscripten을 우선 후보로 조사했다. 출처: https://github.com/white-axe/mkxp-z-libretro-emscripten 및 https://docs.libretro.com/library/mkxp-z/ . 웹 조회의 코어 축약 커밋 5cd3203, 공식 문서의 코어 라이선스 GPLv2. 바이너리 버전·사이트 종속물 라이선스는 미확정이다.
- pulsejet/mkxp-web는 mruby 웹 경로가 RGSS1 전용이므로 후순위다. 출처: https://github.com/pulsejet/mkxp-web . 다운로드하지 않아 커밋 미고정. README 라이선스 설명은 GPLv2+다.
- 받은 외부 코드·바이너리는 없다. HTTPS 다운로드가 WinError 10013으로 실패했다. 기본 명령 도구의 시작 오류는 Node 자식 프로세스로 대체했다. 로컬 서버 바인딩은 성공했다.
- 타이틀·첫 장면·스크린숏·게임 오류는 미확인. 원본 스크립트 수정과 루비 패치는 하지 않았다. 게임 실행 파일·DLL도 실행하지 않았다.
- REPORT-phase0.md에 결과와 재개 조건을 기록했다. phase0 목표는 미달성 상태이며 다음 단계는 진행하지 않는다.

- 최종 추출 재실행 성공. git add는 .git/index.lock Permission denied로 실패하여 커밋하지 못했다. 증거: local/logs/phase0-final-verification.json.
