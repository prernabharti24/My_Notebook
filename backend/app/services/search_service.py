from typing import Optional
from sqlalchemy.orm import Session

from app.models.document import Document
from app.models.folder import Folder
from app.models.note import Note
from app.schemas.common import SearchResultItem


def global_search(
    db: Session, user_id: int, query: str, workspace: Optional[str] = None, limit: int = 30
) -> list[SearchResultItem]:
    q_text = query.strip()
    if not q_text:
        return []
    like_term = f"%{q_text}%"

    # Cache folder names for the user to resolve parent folder names in O(1)
    folder_names = dict(
        db.query(Folder.id, Folder.name).filter(Folder.user_id == user_id).all()
    )

    results: list[SearchResultItem] = []

    fq = db.query(Folder).filter(
        Folder.user_id == user_id,
        Folder.is_deleted.is_(False),
        Folder.name.ilike(like_term),
    )
    if workspace:
        fq = fq.filter(Folder.workspace == workspace)
    for f in fq.order_by(Folder.updated_at.desc()).limit(limit).all():
        results.append(
            SearchResultItem(
                item_type="folder",
                item_id=f.id,
                name=f.name,
                workspace=f.workspace,
                parent_folder_id=f.parent_folder_id,
                parent_folder_name=folder_names.get(f.parent_folder_id)
                if f.parent_folder_id
                else None,
                snippet=f.description,
                updated_at=f.updated_at,
            )
        )

    dq = db.query(Document).filter(
        Document.user_id == user_id,
        Document.is_deleted.is_(False),
        (Document.original_filename.ilike(like_term))
        | (Document.description.ilike(like_term)),
    )
    if workspace:
        dq = dq.filter(Document.workspace == workspace)
    for d in dq.order_by(Document.updated_at.desc()).limit(limit).all():
        results.append(
            SearchResultItem(
                item_type="document",
                item_id=d.id,
                name=d.original_filename,
                workspace=d.workspace,
                parent_folder_id=d.folder_id,
                parent_folder_name=folder_names.get(d.folder_id)
                if d.folder_id
                else None,
                snippet=d.description,
                file_extension=d.file_extension,
                updated_at=d.updated_at,
            )
        )

    nq = db.query(Note).filter(
        Note.user_id == user_id,
        Note.is_deleted.is_(False),
        (Note.title.ilike(like_term)) | (Note.content_text.ilike(like_term)),
    )
    if workspace:
        nq = nq.filter(Note.workspace == workspace)
    for n in nq.order_by(Note.updated_at.desc()).limit(limit).all():
        snippet = n.content_text[:140].strip() if n.content_text else None
        results.append(
            SearchResultItem(
                item_type="note",
                item_id=n.id,
                name=n.title,
                workspace=n.workspace,
                parent_folder_id=n.folder_id,
                parent_folder_name=folder_names.get(n.folder_id)
                if n.folder_id
                else None,
                snippet=snippet,
                updated_at=n.updated_at,
            )
        )

    results.sort(key=lambda r: r.updated_at, reverse=True)
    return results[:limit]
