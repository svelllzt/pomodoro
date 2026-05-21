from fastapi import APIRouter

from app import store
from app.models import TaskCreate, TaskOut, TaskUpdate

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


@router.post("", response_model=TaskOut, status_code=201)
def create_task(payload: TaskCreate) -> TaskOut:
    return store.create_task(payload)


@router.get("", response_model=list[TaskOut])
def list_tasks() -> list[TaskOut]:
    return store.get_tasks()


@router.patch("/{task_id}", response_model=TaskOut)
def update_task(task_id: str, payload: TaskUpdate) -> TaskOut:
    return store.update_task(task_id, payload)


@router.delete("/{task_id}", status_code=204)
def delete_task(task_id: str) -> None:
    store.delete_task(task_id)
