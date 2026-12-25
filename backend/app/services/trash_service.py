from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.document import Document
from app.models.favourite import Favourite
from app.models.folder import Folder
from app.models.note import Note
from app.models.trash import TrashItem
from app.schemas.common import TrashItemResponse
from app.services.folder_service import _collect_descendant_ids
from app.services.storage_service import get_storage_backend


def list_trash(db: Session, user_id: int) -> list[TrashItemResponse]:
    items = (
        db.query(TrashItem)
        .filter(TrashItem.user_id == user_id)
        .order_by(TrashItem.deleted_at.desc())
        .all()
    )
    return [
        TrashItemResponse(
            id=item.id,
            item_type=item.item_type,
            item_id=item.item_id,
            item_name=item.item_name,
            workspace=item.workspace,
            original_parent_folder_id=item.original_parent_folder_id,
            deleted_at=item.deleted_at,
        )
        for item in items
    ]


def restore_trash_item(db: Session, user_id: int, trash_id: int) -> None:
    entry = (
        db.query(TrashItem)
        .filter(TrashItem.id == trash_id, TrashItem.user_id == user_id)
        .first()
    )
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trash item not found.",
        )

    if entry.item_type == "folder":
        folder = (
            db.query(Folder)
            .filter(Folder.id == entry.item_id, Folder.user_id == user_id)
            .first()
        )
        if folder:
            # If original parent was deleted or no longer exists, restore to workspace root
            if folder.parent_folder_id is not None:
                parent = (
                    db.query(Folder)
                    .filter(
                        Folder.id == folder.parent_folder_id,
                        Folder.user_id == user_id,
                        Folder.is_deleted.is_(False),
                    )
                    .first()
                )
                if not parent:
                    folder.parent_folder_id = None

            subtree_ids = _collect_descendant_ids(db, user_id, folder.id)
            db.query(Folder).filter(
                Folder.user_id == user_id, Folder.id.in_(subtree_ids)
            ).update({"is_deleted": False, "deleted_at": None}, synchronize_session=False)
            db.query(Document).filter(
                Document.user_id == user_id, Document.folder_id.in_(subtree_ids)
            ).update({"is_deleted": False, "deleted_at": None}, synchronize_session=False)
            db.query(Note).filter(
                Note.user_id == user_id, Note.folder_id.in_(subtree_ids)
            ).update({"is_deleted": False, "deleted_at": None}, synchronize_session=False)

    elif entry.item_type == "document":
        doc = (
            db.query(Document)
            .filter(Document.id == entry.item_id, Document.user_id == user_id)
            .first()
        )
        if doc:
            if doc.folder_id is not None:
                parent = (
                    db.query(Folder)
                    .filter(
                        Folder.id == doc.folder_id,
                        Folder.user_id == user_id,
                        Folder.is_deleted.is_(False),
                    )
                    .first()
                )
                if not parent:
                    doc.folder_id = None
            doc.is_deleted = False
            doc.deleted_at = None

    elif entry.item_type == "note":
        note = (
            db.query(Note)
            .filter(Note.id == entry.item_id, Note.user_id == user_id)
            .first()
        )
        if note:
            if note.folder_id is not None:
                parent = (
                    db.query(Folder)
                    .filter(
                        Folder.id == note.folder_id,
                        Folder.user_id == user_id,
                        Folder.is_deleted.is_(False),
                    )
                    .first()
                )
                if not parent:
                    note.folder_id = None
            note.is_deleted = False
            note.deleted_at = None

    db.delete(entry)
    db.commit()


def permanently_delete_trash_item(db: Session, user_id: int, trash_id: int) -> None:
    entry = (
        db.query(TrashItem)
        .filter(TrashItem.id == trash_id, TrashItem.user_id == user_id)
        .first()
    )
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trash item not found.",
        )

    storage = get_storage_backend()

    if entry.item_type == "folder":
        folder = (
            db.query(Folder)
            .filter(Folder.id == entry.item_id, Folder.user_id == user_id)
            .first()
        )
        if folder:
            subtree_ids = _collect_descendant_ids(db, user_id, folder.id)
            docs = (
                db.query(Document)
                .filter(
                    Document.user_id == user_id,
                    Document.folder_id.in_(subtree_ids),
                )
                .all()
            )
            for doc in docs:
                storage.delete_file(doc.storage_path)
                db.query(Favourite).filter(
                    Favourite.user_id == user_id,
                    Favourite.item_type == "document",
                    Favourite.item_id == doc.id,
                ).delete(synchronize_session=False)
                db.delete(doc)

            notes = (
                db.query(Note)
                .filter(Note.user_id == user_id, Note.folder_id.in_(subtree_ids))
                .all()
            )
            for note in notes:
                db.query(Favourite).filter(
                    Favourite.user_id == user_id,
                    Favourite.item_type == "note",
                    Favourite.item_id == note.id,
                ).delete(synchronize_session=False)
                db.delete(note)

            db.query(Favourite).filter(
                Favourite.user_id == user_id,
                Favourite.item_type == "folder",
                Favourite.item_id.in_(subtree_ids),
            ).delete(synchronize_session=False)
            db.query(TrashItem).filter(
                TrashItem.user_id == user_id,
                TrashItem.item_type == "folder",
                TrashItem.item_id.in_(subtree_ids),
            ).delete(synchronize_session=False)
            db.delete(folder)

    elif entry.item_type == "document":
        doc = (
            db.query(Document)
            .filter(Document.id == entry.item_id, Document.user_id == user_id)
            .first()
        )
        if doc:
            storage.delete_file(doc.storage_path)
            db.query(Favourite).filter(
                Favourite.user_id == user_id,
                Favourite.item_type == "document",
                Favourite.item_id == doc.id,
            ).delete(synchronize_session=False)
            db.delete(doc)
        db.delete(entry)

    elif entry.item_type == "note":
        note = (
            db.query(Note)
            .filter(Note.id == entry.item_id, Note.user_id == user_id)
            .first()
        )
        if note:
            db.query(Favourite).filter(
                Favourite.user_id == user_id,
                Favourite.item_type == "note",
                Favourite.item_id == note.id,
            ).delete(synchronize_session=False)
            db.delete(note)
        db.delete(entry)

    db.commit()
