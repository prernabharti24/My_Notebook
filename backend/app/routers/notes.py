from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.note import NoteCreate, NoteResponse, NoteUpdate
from app.services import note_service
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/api/notes", tags=["Notes"])


@router.get("", response_model=list[NoteResponse])
def list_notes(
    workspace: Optional[str] = Query(default=None, pattern="^(academics|placement)$"),
    folder_id: Optional[int] = Query(default=None),
    root_only: bool = Query(default=False),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="updated_at", pattern="^(title|created_at|updated_at)$"),
    sort_order: str = Query(default="desc", pattern="^(asc|desc)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return note_service.list_notes(
        db, current_user.id, workspace, folder_id, root_only, search, sort_by, sort_order
    )


@router.get("/{note_id}", response_model=NoteResponse)
def get_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return note_service.get_note_detail(db, current_user.id, note_id)


@router.post("", response_model=NoteResponse, status_code=status.HTTP_201_CREATED)
def create_note(
    payload: NoteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return note_service.create_note(db, current_user.id, payload)


@router.patch("/{note_id}", response_model=NoteResponse)
def update_note(
    note_id: int,
    payload: NoteUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return note_service.update_note(db, current_user.id, note_id, payload)


@router.delete("/{note_id}")
def delete_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    note_service.soft_delete_note(db, current_user.id, note_id)
    return {"message": "Note moved to Trash."}
