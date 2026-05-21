from __future__ import annotations

import random
from datetime import date, datetime, timedelta
from uuid import uuid4

from fastapi import HTTPException

from app.models import (
    DailyHistoryItem,
    PomodoroCompleteResponse,
    PowerUpOut,
    PowerUpUseResponse,
    SettingsOut,
    SettingsUpdate,
    StatsOut,
    TaskCreate,
    TaskOut,
    TaskUpdate,
)

_tasks: dict[str, dict] = {}
_today_pomos = 0
_total_focus_minutes = 0
_daily_history: dict[str, int] = {}
_today_task_pomos: dict[str, int] = {}

_active_powerups: list[dict] = []
_pomodoro_completions = 0
_golden_pomodoros = 0
_break_shield_active = False
_theme_unlock_until: datetime | None = None

_POWERUP_TYPES = [
    "double_focus",
    "break_shield",
    "golden_pomodoro",
    "theme_unlock",
    "future_sight",
    "combo_multiplier",
]

_settings: dict = {
    "focus_minutes": 25,
    "short_break_minutes": 5,
    "long_break_minutes": 15,
    "long_break_interval": 4,
    "auto_start_breaks": False,
    "auto_start_pomodoros": False,
}


def _today_key() -> str:
    return date.today().isoformat()


def _ensure_today_bucket() -> None:
    key = _today_key()
    if key not in _daily_history:
        _daily_history[key] = 0


def _task_to_out(task: dict) -> TaskOut:
    return TaskOut(**task)


def get_settings() -> SettingsOut:
    return SettingsOut(**_settings)


def update_settings(payload: SettingsUpdate) -> SettingsOut:
    for key, value in payload.model_dump(exclude_unset=True).items():
        _settings[key] = value
    return SettingsOut(**_settings)


def _calculate_streak() -> tuple[int, bool]:
    today = date.today()
    today_pomos = _daily_history.get(today.isoformat(), 0)
    streak = 0
    cursor = today if today_pomos > 0 else today - timedelta(days=1)

    while _daily_history.get(cursor.isoformat(), 0) >= 1:
        streak += 1
        cursor -= timedelta(days=1)

    at_risk = today_pomos == 0 and streak > 0
    return streak, at_risk


def get_tasks() -> list[TaskOut]:
    items = sorted(_tasks.values(), key=lambda t: t["created_at"])
    return [_task_to_out(t) for t in items]


def create_task(payload: TaskCreate) -> TaskOut:
    task_id = str(uuid4())
    has_active = any(t["status"] == "active" for t in _tasks.values())
    task = {
        "id": task_id,
        "text": payload.text.strip(),
        "emoji": payload.emoji,
        "estimated_pomos": payload.estimated_pomos,
        "completed_pomos": 0,
        "status": "pending" if has_active else "active",
        "created_at": datetime.now(),
    }
    _tasks[task_id] = task
    return _task_to_out(task)


def _get_task_or_404(task_id: str) -> dict:
    task = _tasks.get(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


def update_task(task_id: str, payload: TaskUpdate) -> TaskOut:
    task = _get_task_or_404(task_id)
    data = payload.model_dump(exclude_unset=True)

    if "status" in data and data["status"] == "active":
        for other in _tasks.values():
            if other["id"] != task_id and other["status"] == "active":
                other["status"] = "pending"

    for key, value in data.items():
        if key == "text" and value is not None:
            task[key] = value.strip()
        else:
            task[key] = value

    if task["completed_pomos"] >= task["estimated_pomos"] and task["status"] != "done":
        task["status"] = "done"

    return _task_to_out(task)


def delete_task(task_id: str) -> None:
    if task_id not in _tasks:
        raise HTTPException(status_code=404, detail="Task not found")
    del _tasks[task_id]
    _today_task_pomos.pop(task_id, None)


def _prune_powerups() -> None:
    now = datetime.now()
    _active_powerups[:] = [
        p
        for p in _active_powerups
        if p["uses_left"] > 0 and p["expires_at"] > now
    ]


def _powerup_to_out(powerup: dict) -> PowerUpOut:
    return PowerUpOut(**powerup)


def _consume_powerup(powerup: dict) -> None:
    powerup["uses_left"] -= 1
    if powerup["uses_left"] <= 0:
        _active_powerups[:] = [p for p in _active_powerups if p["id"] != powerup["id"]]


def get_powerups() -> list[PowerUpOut]:
    _prune_powerups()
    return [_powerup_to_out(p) for p in _active_powerups]


def generate_powerup() -> PowerUpOut:
    global _theme_unlock_until

    _prune_powerups()
    kind = random.choice(_POWERUP_TYPES)
    uses_left = 3 if kind == "combo_multiplier" else 1
    meta: dict = {}

    active = next((t for t in _tasks.values() if t["status"] == "active"), None)
    if kind == "future_sight" and active:
        remaining = max(0, active["estimated_pomos"] - active["completed_pomos"])
        meta = {
            "remaining": remaining,
            "task": active["text"],
        }
    elif kind == "future_sight":
        meta = {"remaining": 0, "task": "задачу"}

    powerup = {
        "id": str(uuid4()),
        "type": kind,
        "uses_left": uses_left,
        "expires_at": datetime.now() + timedelta(minutes=30),
        "meta": meta,
    }
    _active_powerups.append(powerup)

    if kind == "theme_unlock":
        _theme_unlock_until = datetime.now() + timedelta(minutes=10)

    return _powerup_to_out(powerup)


def use_powerup(powerup_id: str) -> PowerUpUseResponse:
    global _break_shield_active, _theme_unlock_until

    _prune_powerups()
    powerup = next((p for p in _active_powerups if p["id"] == powerup_id), None)
    if not powerup:
        raise HTTPException(status_code=404, detail="Power-up not found")

    kind = powerup["type"]
    remaining: PowerUpOut | None = None

    if kind == "break_shield":
        _break_shield_active = True
        _consume_powerup(powerup)
    elif kind == "theme_unlock":
        _theme_unlock_until = datetime.now() + timedelta(minutes=10)
        _consume_powerup(powerup)
    elif kind in ("future_sight", "double_focus", "golden_pomodoro", "combo_multiplier"):
        raise HTTPException(
            status_code=400,
            detail="This power-up is applied automatically",
        )
    else:
        raise HTTPException(status_code=400, detail="Unknown power-up")

    _prune_powerups()
    return PowerUpUseResponse(
        powerup=remaining,
        theme_unlock_until=_theme_unlock_until,
        break_shield_active=_break_shield_active,
    )


def consume_break_shield() -> bool:
    global _break_shield_active
    if not _break_shield_active:
        return False
    _break_shield_active = False
    return True


def get_theme_unlock_until() -> datetime | None:
    if _theme_unlock_until and _theme_unlock_until < datetime.now():
        return None
    return _theme_unlock_until


def complete_pomodoro(task_id: str) -> PomodoroCompleteResponse:
    global _today_pomos, _total_focus_minutes, _golden_pomodoros, _pomodoro_completions

    _prune_powerups()
    task = _get_task_or_404(task_id)
    task["completed_pomos"] += 1

    if task["completed_pomos"] >= task["estimated_pomos"]:
        task["status"] = "done"

    focus_minutes = _settings["focus_minutes"]
    pomos_add = 1
    minutes_add = focus_minutes

    for powerup in list(_active_powerups):
        if powerup["type"] == "double_focus":
            pomos_add = 2
            _consume_powerup(powerup)
        elif powerup["type"] == "combo_multiplier":
            minutes_add = int(focus_minutes * 1.5)
            _consume_powerup(powerup)
        elif powerup["type"] == "golden_pomodoro":
            _golden_pomodoros += 1
            _consume_powerup(powerup)

    _today_pomos += pomos_add
    _total_focus_minutes += minutes_add
    _ensure_today_bucket()
    _daily_history[_today_key()] += pomos_add
    _today_task_pomos[task_id] = _today_task_pomos.get(task_id, 0) + 1

    _pomodoro_completions += 1
    generated = None
    if _pomodoro_completions % 2 == 0:
        generated = generate_powerup()

    return PomodoroCompleteResponse(
        task=_task_to_out(task),
        generated_powerup=generated,
    )


def get_stats() -> StatsOut:
    _ensure_today_bucket()
    streak, streak_at_risk = _calculate_streak()

    chart_history = sorted(_daily_history.items())[-5:]
    full_history = sorted(_daily_history.items())[-30:]

    top_task = None
    if _today_task_pomos:
        top_id = max(_today_task_pomos, key=_today_task_pomos.get)
        top_task = _tasks.get(top_id, {}).get("text")

    return StatsOut(
        today_pomos=_today_pomos,
        total_focus_minutes=_total_focus_minutes,
        top_task=top_task,
        daily_history=[DailyHistoryItem(date=d, pomos=c) for d, c in full_history],
        streak=streak,
        streak_at_risk=streak_at_risk,
        golden_pomodoros=_golden_pomodoros,
    )
