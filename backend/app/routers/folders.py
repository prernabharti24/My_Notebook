from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.folder import (
    BreadcrumbItem,
    FolderCreate,
    FolderMove,
    FolderResponse,
    FolderTreeNode,
    FolderUpdate,
)
from app.services import folder_service
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/api/folders", tags=["Folders"])


@router.get("", response_model=list[FolderResponse])
def list_folders(
    workspace: str = Query(..., pattern="^(academics|placement)$"),
    parent_folder_id: Optional[int] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name", pattern="^(name|created_at|updated_at)$"),
    sort_order: str = Query(default="asc", pattern="^(asc|desc)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return folder_service.list_folders(
        db, current_user.id, workspace, parent_folder_id, search, sort_by, sort_order
    )


@router.get("/tree", response_model=list[FolderTreeNode])
def get_folder_tree(
    workspace: str = Query(..., pattern="^(academics|placement)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return folder_service.get_folder_tree(db, current_user.id, workspace)


@router.get("/{folder_id}", response_model=FolderResponse)
def get_folder(
    folder_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return folder_service.get_folder_detail(db, current_user.id, folder_id)


@router.get("/{folder_id}/breadcrumbs", response_model=list[BreadcrumbItem])
def get_breadcrumbs(
    folder_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return folder_service.get_breadcrumbs(db, current_user.id, folder_id)


@router.post("", response_model=FolderResponse, status_code=status.HTTP_201_CREATED)
def create_folder(
    payload: FolderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return folder_service.create_folder(db, current_user.id, payload)


@router.patch("/{folder_id}", response_model=FolderResponse)
def update_folder(
    folder_id: int,
    payload: FolderUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return folder_service.update_folder(db, current_user.id, folder_id, payload)


@router.post("/{folder_id}/move", response_model=FolderResponse)
def move_folder(
    folder_id: int,
    payload: FolderMove,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return folder_service.move_folder(db, current_user.id, folder_id, payload)


@router.delete("/{folder_id}")
def delete_folder(
    folder_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    folder_service.soft_delete_folder(db, current_user.id, folder_id)
    return {"message": "Folder moved to Trash."}
