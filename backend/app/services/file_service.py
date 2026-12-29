from typing import Optional

from fastapi import HTTPException, UploadFile, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import utcnow
from app.models.document import Document
from app.models.favourite import Favourite
from app.models.folder import Folder
from app.models.trash import TrashItem
from app.schemas.document import DocumentMove, DocumentResponse, DocumentUpdate
from app.services.folder_service import get_owned_folder
from app.services.storage_service import get_storage_backend
from app.utils.validators import sanitize_filename, validate_upload_file, validate_workspace

settings = get_settings()


def get_owned_document(
    db: Session, user_id: int, document_id: int, include_deleted: bool = False
) -> Document:
    q = db.query(Document).filter(
        Document.id == document_id, Document.user_id == user_id
    )
    if not include_deleted:
        q = q.filter(Document.is_deleted.is_(False))
    doc = q.first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found.",
        )
    return doc


def _enrich_documents(
    db: Session, user_id: int, docs: list[Document]
) -> list[DocumentResponse]:
    if not docs:
        return []
    doc_ids = [d.id for d in docs]
    folder_ids = {d.folder_id for d in docs if d.folder_id is not None}

    starred_ids = {
        fav.item_id
        for fav in db.query(Favourite)
        .filter(
            Favourite.user_id == user_id,
            Favourite.item_type == "document",
            Favourite.item_id.in_(doc_ids),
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
        DocumentResponse(
            id=d.id,
            workspace=d.workspace,
            folder_id=d.folder_id,
            folder_name=folder_names.get(d.folder_id) if d.folder_id else None,
            original_filename=d.original_filename,
            mime_type=d.mime_type,
            file_extension=d.file_extension,
            file_size=d.file_size,
            description=d.description,
            is_starred=d.id in starred_ids,
            last_opened_at=d.last_opened_at,
            created_at=d.created_at,
            updated_at=d.updated_at,
        )
        for d in docs
    ]


def list_documents(
    db: Session,
    user_id: int,
    workspace: Optional[str] = None,
    folder_id: Optional[int] = None,
    root_only: bool = False,
    search: Optional[str] = None,
    sort_by: str = "updated_at",
    sort_order: str = "desc",
) -> list[DocumentResponse]:
    q = db.query(Document).filter(
        Document.user_id == user_id, Document.is_deleted.is_(False)
    )
    if workspace is not None:
        ws = validate_workspace(workspace)
        q = q.filter(Document.workspace == ws)

    if folder_id is not None:
        get_owned_folder(db, user_id, folder_id)
        q = q.filter(Document.folder_id == folder_id)
    elif root_only:
        q = q.filter(Document.folder_id.is_(None))

    if search and search.strip():
        term = f"%{search.strip()}%"
        q = q.filter(
            (Document.original_filename.ilike(term))
            | (Document.description.ilike(term))
        )

    col = {
        "name": Document.original_filename,
        "size": Document.file_size,
        "created_at": Document.created_at,
        "updated_at": Document.updated_at,
    }.get(sort_by, Document.updated_at)
    q = q.order_by(col.desc() if sort_order == "desc" else col.asc())
    return _enrich_documents(db, user_id, q.all())


async def upload_documents(
    db: Session,
    user_id: int,
    workspace: str,
    folder_id: Optional[int],
    files: list[UploadFile],
    description: Optional[str] = None,
) -> list[DocumentResponse]:
    ws = validate_workspace(workspace)
    if folder_id is not None:
        folder = get_owned_folder(db, user_id, folder_id)
        if folder.workspace != ws:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Target folder belongs to a different workspace.",
            )

    if not files:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide at least one file to upload.",
        )

    validated_uploads: list[tuple[str, str, str, bytes]] = []
    incoming_bytes = 0
    for upload in files:
        raw = await upload.read()
        clean_name, ext, canonical_mime = validate_upload_file(
            upload.filename or "untitled",
            upload.content_type,
            raw,
            settings.max_upload_bytes,
        )
        validated_uploads.append((clean_name, ext, canonical_mime, raw))
        incoming_bytes += len(raw)

    current_used = (
        db.query(func.coalesce(func.sum(Document.file_size), 0))
        .filter(Document.user_id == user_id)
        .scalar()
        or 0
    )
    if int(current_used) + incoming_bytes > settings.storage_limit_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=(
                f"Storage limit of {settings.STORAGE_LIMIT_GB} GB exceeded. "
                "Permanently delete files from Trash to free up space."
            ),
        )

    storage = get_storage_backend()
    created_docs: list[Document] = []

    for clean_name, ext, canonical_mime, raw in validated_uploads:
        stored_filename, rel_path = storage.save_bytes(user_id, ext, raw)
        doc = Document(
            user_id=user_id,
            folder_id=folder_id,
            workspace=ws,
            original_filename=clean_name,
            stored_filename=stored_filename,
            storage_path=rel_path,
            storage_provider="local",
            mime_type=canonical_mime,
            file_extension=ext,
            file_size=len(raw),
            description=description.strip() if description else None,
        )
        db.add(doc)
        created_docs.append(doc)

    db.commit()
    for d in created_docs:
        db.refresh(d)
    return _enrich_documents(db, user_id, created_docs)


def update_document(
    db: Session, user_id: int, document_id: int, payload: DocumentUpdate
) -> DocumentResponse:
    doc = get_owned_document(db, user_id, document_id)
    if payload.original_filename is not None:
        cleaned = sanitize_filename(payload.original_filename)
        # Preserve original extension if user omitted it during rename
        if "." not in cleaned and doc.file_extension:
            cleaned = f"{cleaned}.{doc.file_extension}"
        doc.original_filename = cleaned
    if payload.description is not None:
        doc.description = payload.description.strip() or None
    db.commit()
    db.refresh(doc)
    return _enrich_documents(db, user_id, [doc])[0]


def move_document(
    db: Session, user_id: int, document_id: int, payload: DocumentMove
) -> DocumentResponse:
    doc = get_owned_document(db, user_id, document_id)
    if payload.target_folder_id is not None:
        target = get_owned_folder(db, user_id, payload.target_folder_id)
        doc.folder_id = target.id
        doc.workspace = target.workspace
    else:
        doc.folder_id = None
        if payload.target_workspace:
            doc.workspace = validate_workspace(payload.target_workspace)
    db.commit()
    db.refresh(doc)
    return _enrich_documents(db, user_id, [doc])[0]


def mark_document_opened(db: Session, user_id: int, document_id: int) -> Document:
    doc = get_owned_document(db, user_id, document_id)
    doc.last_opened_at = utcnow()
    db.commit()
    db.refresh(doc)
    return doc


def soft_delete_document(db: Session, user_id: int, document_id: int) -> None:
    doc = get_owned_document(db, user_id, document_id)
    now = utcnow()
    doc.is_deleted = True
    doc.deleted_at = now

    existing_trash = (
        db.query(TrashItem)
        .filter(
            TrashItem.user_id == user_id,
            TrashItem.item_type == "document",
            TrashItem.item_id == doc.id,
        )
        .first()
    )
    if not existing_trash:
        db.add(
            TrashItem(
                user_id=user_id,
                item_type="document",
                item_id=doc.id,
                item_name=doc.original_filename,
                workspace=doc.workspace,
                original_parent_folder_id=doc.folder_id,
                deleted_at=now,
            )
        )
    db.commit()
