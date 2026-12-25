from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.document import Document
from app.models.favourite import Favourite
from app.models.folder import Folder
from app.models.note import Note
from app.models.user import User
from app.schemas.common import FavouriteItemResponse, FavouriteToggleRequest
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/api/favourites", tags=["Favourites"])


@router.get("", response_model=list[FavouriteItemResponse])
def list_favourites(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    favs = (
        db.query(Favourite)
        .filter(Favourite.user_id == current_user.id)
        .order_by(Favourite.created_at.desc())
        .all()
    )
    folder_names = dict(
        db.query(Folder.id, Folder.name).filter(Folder.user_id == current_user.id).all()
    )

    items: list[FavouriteItemResponse] = []
    for fav in favs:
        if fav.item_type == "folder":
            obj = (
                db.query(Folder)
                .filter(
                    Folder.id == fav.item_id,
                    Folder.user_id == current_user.id,
                    Folder.is_deleted.is_(False),
                )
                .first()
            )
            if obj:
                items.append(
                    FavouriteItemResponse(
                        id=fav.id,
                        item_type="folder",
                        item_id=obj.id,
                        name=obj.name,
                        workspace=obj.workspace,
                        parent_folder_id=obj.parent_folder_id,
                        folder_name=folder_names.get(obj.parent_folder_id)
                        if obj.parent_folder_id
                        else None,
                        updated_at=obj.updated_at,
                        starred_at=fav.created_at,
                    )
                )
        elif fav.item_type == "document":
            obj = (
                db.query(Document)
                .filter(
                    Document.id == fav.item_id,
                    Document.user_id == current_user.id,
                    Document.is_deleted.is_(False),
                )
                .first()
            )
            if obj:
                items.append(
                    FavouriteItemResponse(
                        id=fav.id,
                        item_type="document",
                        item_id=obj.id,
                        name=obj.original_filename,
                        workspace=obj.workspace,
                        parent_folder_id=obj.folder_id,
                        folder_name=folder_names.get(obj.folder_id)
                        if obj.folder_id
                        else None,
                        file_extension=obj.file_extension,
                        file_size=obj.file_size,
                        mime_type=obj.mime_type,
                        updated_at=obj.updated_at,
                        starred_at=fav.created_at,
                    )
                )
        elif fav.item_type == "note":
            obj = (
                db.query(Note)
                .filter(
                    Note.id == fav.item_id,
                    Note.user_id == current_user.id,
                    Note.is_deleted.is_(False),
                )
                .first()
            )
            if obj:
                items.append(
                    FavouriteItemResponse(
                        id=fav.id,
                        item_type="note",
                        item_id=obj.id,
                        name=obj.title,
                        workspace=obj.workspace,
                        parent_folder_id=obj.folder_id,
                        folder_name=folder_names.get(obj.folder_id)
                        if obj.folder_id
                        else None,
                        updated_at=obj.updated_at,
                        starred_at=fav.created_at,
                    )
                )
    return items


@router.post("/toggle")
def toggle_favourite(
    payload: FavouriteToggleRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    model_map = {"folder": Folder, "document": Document, "note": Note}
    model = model_map[payload.item_type]
    target = (
        db.query(model)
        .filter(
            model.id == payload.item_id,
            model.user_id == current_user.id,
            model.is_deleted.is_(False),
        )
        .first()
    )
    if not target:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Item not found.",
        )

    existing = (
        db.query(Favourite)
        .filter(
            Favourite.user_id == current_user.id,
            Favourite.item_type == payload.item_type,
            Favourite.item_id == payload.item_id,
        )
        .first()
    )
    if existing:
        db.delete(existing)
        db.commit()
        return {"is_starred": False}

    db.add(
        Favourite(
            user_id=current_user.id,
            item_type=payload.item_type,
            item_id=payload.item_id,
        )
    )
    db.commit()
    return {"is_starred": True}
