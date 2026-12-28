"""Serve the game and audit one finished six-turn game at a time."""

from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles

from .review import Audit, Case, review

WEB = Path(__file__).parent / "web"


def create_app() -> FastAPI:
    app = FastAPI(
        title="Shadow Box",
        version="1.0.0",
        description="Independent review of a completed fictional game.",
    )

    @app.get("/healthz")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.post("/api/review")
    def audit(case: Case) -> Audit:
        """Rebuild the deck and probabilities from a finished game export."""
        try:
            return review(case)
        except ValueError as error:
            raise HTTPException(status_code=422, detail=str(error)) from error

    app.mount("/", StaticFiles(directory=WEB, html=True), name="game")
    return app
