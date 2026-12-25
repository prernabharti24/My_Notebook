from typing import Optional
from urllib.parse import quote

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.document import Document
from app.models.user import User
from app.schemas.document import DocumentMove, DocumentResponse, DocumentUpdate
from app.services import file_service
from app.services.storage_service import get_storage_backend
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/api/documents", tags=["Documents"])


@router.get("", response_model=list[DocumentResponse])
def list_documents(
    workspace: Optional[str] = Query(default=None, pattern="^(academics|placement)$"),
    folder_id: Optional[int] = Query(default=None),
    root_only: bool = Query(default=False),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="updated_at", pattern="^(name|size|created_at|updated_at)$"),
    sort_order: str = Query(default="desc", pattern="^(asc|desc)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return file_service.list_documents(
        db, current_user.id, workspace, folder_id, root_only, search, sort_by, sort_order
    )


@router.get("/recent", response_model=list[DocumentResponse])
def recent_documents(
    limit: int = Query(default=25, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    docs = (
        db.query(Document)
        .filter(Document.user_id == current_user.id, Document.is_deleted.is_(False))
        .order_by(func.coalesce(Document.last_opened_at, Document.updated_at).desc())
        .limit(limit)
        .all()
    )
    return file_service._enrich_documents(db, current_user.id, docs)


@router.post("/upload", response_model=list[DocumentResponse], status_code=status.HTTP_201_CREATED)
async def upload_documents(
    workspace: str = Form(...),
    folder_id: Optional[int] = Form(default=None),
    description: Optional[str] = Form(default=None),
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await file_service.upload_documents(
        db, current_user.id, workspace, folder_id, files, description
    )


@router.get("/{document_id}", response_model=DocumentResponse)
def get_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = file_service.get_owned_document(db, current_user.id, document_id)
    return file_service._enrich_documents(db, current_user.id, [doc])[0]


@router.get("/{document_id}/preview")
def preview_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = file_service.mark_document_opened(db, current_user.id, document_id)
    storage = get_storage_backend()
    file_path = storage.resolve_path(doc.storage_path)
    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stored file not found on disk.",
        )
    encoded = quote(doc.original_filename)
    headers = {"Content-Disposition": f"inline; filename*=UTF-8''{encoded}"}
    return FileResponse(path=str(file_path), media_type=doc.mime_type, headers=headers)


@router.get("/{document_id}/download")
def download_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = file_service.mark_document_opened(db, current_user.id, document_id)
    storage = get_storage_backend()
    file_path = storage.resolve_path(doc.storage_path)
    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stored file not found on disk.",
        )
    return FileResponse(
        path=str(file_path),
        media_type=doc.mime_type,
        filename=doc.original_filename,
    )


@router.patch("/{document_id}", response_model=DocumentResponse)
def update_document(
    document_id: int,
    payload: DocumentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return file_service.update_document(db, current_user.id, document_id, payload)


@router.post("/{document_id}/move", response_model=DocumentResponse)
def move_document(
    document_id: int,
    payload: DocumentMove,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return file_service.move_document(db, current_user.id, document_id, payload)


@router.delete("/{document_id}")
def delete_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    file_service.soft_delete_document(db, current_user.id, document_id)
    return {"message": "Document moved to Trash."}
