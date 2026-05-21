from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from app.routers import pages, powerups, settings, stats, tasks

STATIC_DIR = Path(__file__).resolve().parent / "static"


def create_app() -> FastAPI:
    app = FastAPI(title="Pomodoro", version="1.0.0")
    app.include_router(pages.router)
    app.include_router(tasks.router)
    app.include_router(stats.router)
    app.include_router(settings.router)
    app.include_router(powerups.router)
    app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
    return app


app = create_app()
