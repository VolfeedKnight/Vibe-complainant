from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .data import GAME_DATA, SCOREBOARD

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
INDEX_HTML = STATIC_DIR / "index.html"

app = FastAPI(title="Civil Servant Adventure")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


class ScoreCreate(BaseModel):
    nickname: str = Field(min_length=1, max_length=16)
    score: int = Field(ge=0)
    stage_id: str = Field(min_length=1)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/game-data")
def game_data() -> dict[str, object]:
    return GAME_DATA


@app.get("/api/scores")
def list_scores() -> dict[str, list[dict[str, object]]]:
    return {"scores": SCOREBOARD}


@app.post("/api/scores", status_code=201)
def create_score(payload: ScoreCreate) -> dict[str, object]:
    record = payload.model_dump()
    SCOREBOARD.append(record)
    SCOREBOARD.sort(key=lambda item: int(item["score"]), reverse=True)
    return {"score": record}


@app.get("/")
def index() -> FileResponse:
    if not INDEX_HTML.exists():
        raise HTTPException(status_code=404, detail="Frontend not built")
    return FileResponse(INDEX_HTML)
