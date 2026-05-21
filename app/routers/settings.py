from fastapi import APIRouter

from app import store
from app.models import SettingsOut, SettingsUpdate

router = APIRouter(prefix="/api/settings", tags=["settings"])


@router.get("", response_model=SettingsOut)
def get_settings() -> SettingsOut:
    return store.get_settings()


@router.patch("", response_model=SettingsOut)
def patch_settings(payload: SettingsUpdate) -> SettingsOut:
    return store.update_settings(payload)
