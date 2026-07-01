from __future__ import annotations

import httpx
import pytest

from app.main import app


@pytest.mark.anyio
async def test_health_endpoint():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


@pytest.mark.anyio
async def test_game_data_endpoint():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/game-data")
    assert response.status_code == 200
    data = response.json()
    assert data["game"]["title"] == "민원 종결전선"
    assert len(data["stages"]) >= 4
    assert data["stages"][0]["enemies"][0]["type"] == "walker"


@pytest.mark.anyio
async def test_score_roundtrip():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        create = await client.post(
            "/api/scores",
            json={"nickname": "tester", "score": 320, "stage_id": "civil-service-hall"},
        )
        assert create.status_code == 201
        assert create.json()["score"]["nickname"] == "tester"

        scores = await client.get("/api/scores")
    assert scores.status_code == 200
    assert scores.json()["scores"][0]["score"] >= 320
