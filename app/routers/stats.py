from fastapi import APIRouter

from app import store
from app.models import PomodoroComplete, PomodoroCompleteResponse, StatsOut

router = APIRouter(prefix="/api", tags=["stats"])


@router.get("/stats", response_model=StatsOut)
def get_stats() -> StatsOut:
    return store.get_stats()


@router.post("/pomodoro/complete", response_model=PomodoroCompleteResponse)
def complete_pomodoro(payload: PomodoroComplete) -> PomodoroCompleteResponse:
    return store.complete_pomodoro(payload.task_id)
