from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.trash import TrashItem
from app.models.user import User
from app.schemas.common import TrashItemResponse
from app.services import trash_service
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/api/trash", tags=["Trash"])


@router.get("", response_model=list[TrashItemResponse])
def list_trash(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return trash_service.list_trash(db, current_user.id)


@router.post("/{trash_id}/restore")
def restore_item(
    trash_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trash_service.restore_trash_item(db, current_user.id, trash_id)
    return {"message": "Item restored successfully."}


@router.delete("/{trash_id}")
def permanently_delete_item(
    trash_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trash_service.permanently_delete_trash_item(db, current_user.id, trash_id)
    return {"message": "Item permanently deleted."}


@router.delete("")
def empty_trash(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    entries = db.query(TrashItem).filter(TrashItem.user_id == current_user.id).all()
    for entry in entries:
        # Re-check existence in case folder cascade already removed child entries
        still_exists = db.query(TrashItem).filter(TrashItem.id == entry.id).first()
        if still_exists:
            trash_service.permanently_delete_trash_item(db, current_user.id, entry.id)
    return {"message": "Trash emptied."}
