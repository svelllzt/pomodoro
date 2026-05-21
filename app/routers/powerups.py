from fastapi import APIRouter

from app import store
from app.models import PowerUpOut, PowerUpUseResponse

router = APIRouter(prefix="/api/powerups", tags=["powerups"])


@router.get("", response_model=list[PowerUpOut])
def list_powerups() -> list[PowerUpOut]:
    return store.get_powerups()


@router.post("/generate", response_model=PowerUpOut)
def generate_powerup() -> PowerUpOut:
    return store.generate_powerup()


@router.post("/{powerup_id}/use", response_model=PowerUpUseResponse)
def use_powerup(powerup_id: str) -> PowerUpUseResponse:
    return store.use_powerup(powerup_id)
