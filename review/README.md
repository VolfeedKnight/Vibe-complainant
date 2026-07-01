# 민원 종결전선

포스트 아포칼립스 분위기의 횡스크롤 액션 게임입니다. 공무원이 폐허가 된 행정도시를 돌파하며 민원 폭주단을 제압합니다.

## 기술 스택

- FE: HTML + CSS + JavaScript
- BE: Python + FastAPI
- 패키지/실행 도구: `uv`

## 구현 범위

- 캔버스 기반 2D 횡스크롤 액션
- 스테이지 4개
- 적 타입별 패턴 차등화
- 서류 투척 공격, 충돌 이펙트, 화면 흔들림
- Web Audio API 기반 전장 BGM
- 최종 스테이지 이후 무한 모드 전환
- 처치 수에 따른 무기 업그레이드
- FastAPI 기반 게임 데이터 및 점수 API

## 실행 방법

```bash
uv sync --extra dev
uv run uvicorn app.main:app --reload
```

브라우저에서 다음 주소를 열면 됩니다.

```text
http://127.0.0.1:8000
```

## 조작

- 이동: `A` / `D` 또는 방향키
- 점프: `W` / `Space` / 위쪽 방향키
- 서류 투척: `J`
- 재시작: `R`

## API

- `GET /api/health`
- `GET /api/game-data`
- `POST /api/scores`
- `GET /api/scores`

## 테스트

```bash
uv run pytest
```
