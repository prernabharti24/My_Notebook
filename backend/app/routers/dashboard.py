from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models.document import Document
from app.models.favourite import Favourite
from app.models.folder import Folder
from app.models.note import Note
from app.models.user import User
from app.schemas.common import DashboardResponse, WorkspaceSummary
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


def _build_workspace_summary(db: Session, user_id: int, workspace: str) -> WorkspaceSummary:
    folder_count = (
        db.query(func.count(Folder.id))
        .filter(
            Folder.user_id == user_id,
            Folder.workspace == workspace,
            Folder.is_deleted.is_(False),
        )
        .scalar()
        or 0
    )
    doc_count = (
        db.query(func.count(Document.id))
        .filter(
            Document.user_id == user_id,
            Document.workspace == workspace,
            Document.is_deleted.is_(False),
        )
        .scalar()
        or 0
    )
    note_count = (
        db.query(func.count(Note.id))
        .filter(
            Note.user_id == user_id,
            Note.workspace == workspace,
            Note.is_deleted.is_(False),
        )
        .scalar()
        or 0
    )

    recent_docs = (
        db.query(Document)
        .filter(
            Document.user_id == user_id,
            Document.workspace == workspace,
            Document.is_deleted.is_(False),
        )
        .order_by(Document.updated_at.desc())
        .limit(3)
        .all()
    )
    recent_notes = (
        db.query(Note)
        .filter(
            Note.user_id == user_id,
            Note.workspace == workspace,
            Note.is_deleted.is_(False),
        )
        .order_by(Note.updated_at.desc())
        .limit(3)
        .all()
    )

    recent_items = [
        {
            "item_type": "document",
            "id": d.id,
            "name": d.original_filename,
            "folder_id": d.folder_id,
            "updated_at": d.updated_at.isoformat(),
        }
        for d in recent_docs
    ] + [
        {
            "item_type": "note",
            "id": n.id,
            "name": n.title,
            "folder_id": n.folder_id,
            "updated_at": n.updated_at.isoformat(),
        }
        for n in recent_notes
    ]
    recent_items.sort(key=lambda x: x["updated_at"], reverse=True)

    return WorkspaceSummary(
        workspace=workspace,
        folder_count=folder_count,
        document_count=doc_count,
        note_count=note_count,
        recent_items=recent_items[:4],
    )


@router.get("", response_model=DashboardResponse)
def get_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    uid = current_user.id
    academics = _build_workspace_summary(db, uid, "academics")
    placement = _build_workspace_summary(db, uid, "placement")

    total_folders = academics.folder_count + placement.folder_count
    total_documents = academics.document_count + placement.document_count
    total_notes = academics.note_count + placement.note_count

    storage_used = (
        db.query(func.coalesce(func.sum(Document.file_size), 0))
        .filter(Document.user_id == uid)
        .scalar()
        or 0
    )

    recent_docs = (
        db.query(Document)
        .filter(Document.user_id == uid, Document.is_deleted.is_(False))
        .order_by(func.coalesce(Document.last_opened_at, Document.updated_at).desc())
        .limit(6)
        .all()
    )
    recently_opened = [
        {
            "id": d.id,
            "item_type": "document",
            "name": d.original_filename,
            "workspace": d.workspace,
            "folder_id": d.folder_id,
            "file_extension": d.file_extension,
            "file_size": d.file_size,
            "mime_type": d.mime_type,
            "timestamp": (d.last_opened_at or d.updated_at).isoformat(),
        }
        for d in recent_docs
    ]

    recent_folders_rows = (
        db.query(Folder)
        .filter(Folder.user_id == uid, Folder.is_deleted.is_(False))
        .order_by(Folder.created_at.desc())
        .limit(6)
        .all()
    )
    recently_created_folders = [
        {
            "id": f.id,
            "name": f.name,
            "workspace": f.workspace,
            "parent_folder_id": f.parent_folder_id,
            "color": f.color,
            "created_at": f.created_at.isoformat(),
        }
        for f in recent_folders_rows
    ]

    starred_doc_ids = [
        f.item_id
        for f in db.query(Favourite)
        .filter(Favourite.user_id == uid, Favourite.item_type == "document")
        .order_by(Favourite.created_at.desc())
        .limit(6)
        .all()
    ]
    starred_documents = []
    if starred_doc_ids:
        docs = (
            db.query(Document)
            .filter(
                Document.user_id == uid,
                Document.id.in_(starred_doc_ids),
                Document.is_deleted.is_(False),
            )
            .all()
        )
        starred_documents = [
            {
                "id": d.id,
                "name": d.original_filename,
                "workspace": d.workspace,
                "folder_id": d.folder_id,
                "file_extension": d.file_extension,
                "file_size": d.file_size,
                "mime_type": d.mime_type,
                "updated_at": d.updated_at.isoformat(),
            }
            for d in docs
        ]

    recent_notes_rows = (
        db.query(Note)
        .filter(Note.user_id == uid, Note.is_deleted.is_(False))
        .order_by(Note.updated_at.desc())
        .limit(6)
        .all()
    )
    recent_notes = [
        {
            "id": n.id,
            "title": n.title,
            "workspace": n.workspace,
            "folder_id": n.folder_id,
            "snippet": (n.content_text[:110].strip() if n.content_text else ""),
            "updated_at": n.updated_at.isoformat(),
        }
        for n in recent_notes_rows
    ]

    return DashboardResponse(
        academics=academics,
        placement=placement,
        recently_opened=recently_opened,
        recently_created_folders=recently_created_folders,
        starred_documents=starred_documents,
        recent_notes=recent_notes,
        total_documents=total_documents,
        total_folders=total_folders,
        total_notes=total_notes,
        storage_used_bytes=int(storage_used),
        storage_limit_bytes=get_settings().storage_limit_bytes,
    )
