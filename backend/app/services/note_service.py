from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.database import utcnow
from app.models.favourite import Favourite
from app.models.folder import Folder
from app.models.note import Note
from app.models.trash import TrashItem
from app.schemas.note import NoteCreate, NoteResponse, NoteUpdate
from app.services.folder_service import get_owned_folder
from app.utils.validators import html_to_plain_text, validate_workspace


def get_owned_note(
    db: Session, user_id: int, note_id: int, include_deleted: bool = False
) -> Note:
    q = db.query(Note).filter(Note.id == note_id, Note.user_id == user_id)
    if not include_deleted:
        q = q.filter(Note.is_deleted.is_(False))
    note = q.first()
    if not note:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found.",
        )
    return note


def _enrich_notes(db: Session, user_id: int, notes: list[Note]) -> list[NoteResponse]:
    if not notes:
        return []
    note_ids = [n.id for n in notes]
    folder_ids = {n.folder_id for n in notes if n.folder_id is not None}

    starred_ids = {
        fav.item_id
        for fav in db.query(Favourite)
        .filter(
            Favourite.user_id == user_id,
            Favourite.item_type == "note",
            Favourite.item_id.in_(note_ids),
        )
        .all()
    }
    folder_names: dict[int, str] = {}
    if folder_ids:
        folder_names = dict(
            db.query(Folder.id, Folder.name)
            .filter(Folder.user_id == user_id, Folder.id.in_(folder_ids))
            .all()
        )

    return [
        NoteResponse(
            id=n.id,
            workspace=n.workspace,
            folder_id=n.folder_id,
            folder_name=folder_names.get(n.folder_id) if n.folder_id else None,
            title=n.title,
            content_html=n.content_html,
            content_text=n.content_text,
            is_starred=n.id in starred_ids,
            last_opened_at=n.last_opened_at,
            created_at=n.created_at,
            updated_at=n.updated_at,
        )
        for n in notes
    ]


def list_notes(
    db: Session,
    user_id: int,
    workspace: Optional[str] = None,
    folder_id: Optional[int] = None,
    root_only: bool = False,
    search: Optional[str] = None,
    sort_by: str = "updated_at",
    sort_order: str = "desc",
) -> list[NoteResponse]:
    q = db.query(Note).filter(Note.user_id == user_id, Note.is_deleted.is_(False))
    if workspace is not None:
        ws = validate_workspace(workspace)
        q = q.filter(Note.workspace == ws)

    if folder_id is not None:
        get_owned_folder(db, user_id, folder_id)
        q = q.filter(Note.folder_id == folder_id)
    elif root_only:
        q = q.filter(Note.folder_id.is_(None))

    if search and search.strip():
        term = f"%{search.strip()}%"
        q = q.filter((Note.title.ilike(term)) | (Note.content_text.ilike(term)))

    col = {
        "title": Note.title,
        "created_at": Note.created_at,
        "updated_at": Note.updated_at,
    }.get(sort_by, Note.updated_at)
    q = q.order_by(col.desc() if sort_order == "desc" else col.asc())
    return _enrich_notes(db, user_id, q.all())


def get_note_detail(db: Session, user_id: int, note_id: int) -> NoteResponse:
    note = get_owned_note(db, user_id, note_id)
    note.last_opened_at = utcnow()
    db.commit()
    db.refresh(note)
    return _enrich_notes(db, user_id, [note])[0]


def create_note(db: Session, user_id: int, payload: NoteCreate) -> NoteResponse:
    ws = validate_workspace(payload.workspace)
    if payload.folder_id is not None:
        folder = get_owned_folder(db, user_id, payload.folder_id)
        if folder.workspace != ws:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Note folder belongs to a different workspace.",
            )

    title = payload.title.strip() or "Untitled Note"
    plain = html_to_plain_text(payload.content_html)
    note = Note(
        user_id=user_id,
        workspace=ws,
        folder_id=payload.folder_id,
        title=title,
        content_html=payload.content_html,
        content_text=plain,
        last_opened_at=utcnow(),
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return _enrich_notes(db, user_id, [note])[0]


def update_note(
    db: Session, user_id: int, note_id: int, payload: NoteUpdate
) -> NoteResponse:
    note = get_owned_note(db, user_id, note_id)
    if payload.title is not None:
        note.title = payload.title.strip() or "Untitled Note"
    if payload.content_html is not None:
        note.content_html = payload.content_html
        note.content_text = html_to_plain_text(payload.content_html)
    if payload.folder_id is not None:
        target = get_owned_folder(db, user_id, payload.folder_id)
        note.folder_id = target.id
        note.workspace = target.workspace
    elif payload.workspace is not None:
        note.workspace = validate_workspace(payload.workspace)

    db.commit()
    db.refresh(note)
    return _enrich_notes(db, user_id, [note])[0]


def soft_delete_note(db: Session, user_id: int, note_id: int) -> None:
    note = get_owned_note(db, user_id, note_id)
    now = utcnow()
    note.is_deleted = True
    note.deleted_at = now

    existing_trash = (
        db.query(TrashItem)
        .filter(
            TrashItem.user_id == user_id,
            TrashItem.item_type == "note",
            TrashItem.item_id == note.id,
        )
        .first()
    )
    if not existing_trash:
        db.add(
            TrashItem(
                user_id=user_id,
                item_type="note",
                item_id=note.id,
                item_name=note.title,
                workspace=note.workspace,
                original_parent_folder_id=note.folder_id,
                deleted_at=now,
            )
        )
    db.commit()
