from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field


class TaskCreate(BaseModel):
    text: str = Field(min_length=1, max_length=200)
    emoji: str = Field(min_length=1, max_length=4)
    estimated_pomos: int = Field(ge=1, le=99)


class TaskUpdate(BaseModel):
    text: str | None = Field(default=None, min_length=1, max_length=200)
    emoji: str | None = Field(default=None, min_length=1, max_length=4)
    estimated_pomos: int | None = Field(default=None, ge=1, le=99)
    status: Literal["active", "done", "pending"] | None = None


class TaskOut(BaseModel):
    id: str
    text: str
    emoji: str
    estimated_pomos: int
    completed_pomos: int
    status: Literal["active", "done", "pending"]
    created_at: datetime


class PomodoroComplete(BaseModel):
    task_id: str


class PomodoroCompleteResponse(BaseModel):
    task: TaskOut
    generated_powerup: "PowerUpOut | None" = None


class DailyHistoryItem(BaseModel):
    date: str
    pomos: int


class StatsOut(BaseModel):
    today_pomos: int
    total_focus_minutes: int
    top_task: str | None
    daily_history: list[DailyHistoryItem]
    streak: int
    streak_at_risk: bool
    golden_pomodoros: int = 0


class SettingsOut(BaseModel):
    focus_minutes: int = 25
    short_break_minutes: int = 5
    long_break_minutes: int = 15
    long_break_interval: int = 4
    auto_start_breaks: bool = False
    auto_start_pomodoros: bool = False


class SettingsUpdate(BaseModel):
    focus_minutes: int | None = Field(default=None, ge=1, le=120)
    short_break_minutes: int | None = Field(default=None, ge=1, le=60)
    long_break_minutes: int | None = Field(default=None, ge=1, le=60)
    long_break_interval: int | None = Field(default=None, ge=1, le=12)
    auto_start_breaks: bool | None = None
    auto_start_pomodoros: bool | None = None


PowerUpType = Literal[
    "double_focus",
    "break_shield",
    "golden_pomodoro",
    "theme_unlock",
    "future_sight",
    "combo_multiplier",
]


class PowerUpOut(BaseModel):
    id: str
    type: PowerUpType
    uses_left: int
    expires_at: datetime
    meta: dict[str, Any] = Field(default_factory=dict)


class PowerUpUseResponse(BaseModel):
    powerup: PowerUpOut | None = None
    theme_unlock_until: datetime | None = None
    break_shield_active: bool = False


PomodoroCompleteResponse.model_rebuild()
