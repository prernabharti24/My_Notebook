from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import utcnow
from app.models.document import Document
from app.models.favourite import Favourite
from app.models.folder import Folder
from app.models.note import Note
from app.models.trash import TrashItem
from app.schemas.folder import BreadcrumbItem, FolderCreate, FolderMove, FolderResponse, FolderTreeNode, FolderUpdate
from app.utils.validators import FOLDER_COLORS, validate_workspace


def get_owned_folder(
    db: Session, user_id: int, folder_id: int, include_deleted: bool = False
) -> Folder:
    q = db.query(Folder).filter(Folder.id == folder_id, Folder.user_id == user_id)
    if not include_deleted:
        q = q.filter(Folder.is_deleted.is_(False))
    folder = q.first()
    if not folder:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Folder not found.",
        )
    return folder


def _ensure_unique_sibling_name(
    db: Session,
    user_id: int,
    workspace: str,
    parent_folder_id: Optional[int],
    name: str,
    exclude_folder_id: Optional[int] = None,
) -> None:
    q = db.query(Folder).filter(
        Folder.user_id == user_id,
        Folder.workspace == workspace,
        Folder.is_deleted.is_(False),
        func.lower(Folder.name) == name.strip().lower(),
    )
    if parent_folder_id is None:
        q = q.filter(Folder.parent_folder_id.is_(None))
    else:
        q = q.filter(Folder.parent_folder_id == parent_folder_id)
    if exclude_folder_id is not None:
        q = q.filter(Folder.id != exclude_folder_id)
    if q.first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A folder named '{name.strip()}' already exists in this location.",
        )


def _enrich_folders(db: Session, user_id: int, folders: list[Folder]) -> list[FolderResponse]:
    if not folders:
        return []
    folder_ids = [f.id for f in folders]

    starred_ids = {
        fav.item_id
        for fav in db.query(Favourite)
        .filter(
            Favourite.user_id == user_id,
            Favourite.item_type == "folder",
            Favourite.item_id.in_(folder_ids),
        )
        .all()
    }

    sub_counts = dict(
        db.query(Folder.parent_folder_id, func.count(Folder.id))
        .filter(
            Folder.user_id == user_id,
            Folder.is_deleted.is_(False),
            Folder.parent_folder_id.in_(folder_ids),
        )
        .group_by(Folder.parent_folder_id)
        .all()
    )
    doc_counts = dict(
        db.query(Document.folder_id, func.count(Document.id))
        .filter(
            Document.user_id == user_id,
            Document.is_deleted.is_(False),
            Document.folder_id.in_(folder_ids),
        )
        .group_by(Document.folder_id)
        .all()
    )
    note_counts = dict(
        db.query(Note.folder_id, func.count(Note.id))
        .filter(
            Note.user_id == user_id,
            Note.is_deleted.is_(False),
            Note.folder_id.in_(folder_ids),
        )
        .group_by(Note.folder_id)
        .all()
    )

    return [
        FolderResponse(
            id=f.id,
            workspace=f.workspace,
            name=f.name,
            parent_folder_id=f.parent_folder_id,
            color=f.color,
            description=f.description,
            is_starred=f.id in starred_ids,
            subfolder_count=sub_counts.get(f.id, 0),
            document_count=doc_counts.get(f.id, 0),
            note_count=note_counts.get(f.id, 0),
            created_at=f.created_at,
            updated_at=f.updated_at,
        )
        for f in folders
    ]


def list_folders(
    db: Session,
    user_id: int,
    workspace: str,
    parent_folder_id: Optional[int] = None,
    search: Optional[str] = None,
    sort_by: str = "name",
    sort_order: str = "asc",
) -> list[FolderResponse]:
    ws = validate_workspace(workspace)
    q = db.query(Folder).filter(
        Folder.user_id == user_id,
        Folder.workspace == ws,
        Folder.is_deleted.is_(False),
    )
    if parent_folder_id is None:
        q = q.filter(Folder.parent_folder_id.is_(None))
    else:
        get_owned_folder(db, user_id, parent_folder_id)
        q = q.filter(Folder.parent_folder_id == parent_folder_id)

    if search and search.strip():
        q = q.filter(Folder.name.ilike(f"%{search.strip()}%"))

    col = {
        "name": Folder.name,
        "created_at": Folder.created_at,
        "updated_at": Folder.updated_at,
    }.get(sort_by, Folder.name)
    q = q.order_by(col.desc() if sort_order == "desc" else col.asc())
    return _enrich_folders(db, user_id, q.all())


def get_folder_detail(db: Session, user_id: int, folder_id: int) -> FolderResponse:
    folder = get_owned_folder(db, user_id, folder_id)
    return _enrich_folders(db, user_id, [folder])[0]


def get_breadcrumbs(db: Session, user_id: int, folder_id: int) -> list[BreadcrumbItem]:
    trail: list[BreadcrumbItem] = []
    current_id: Optional[int] = folder_id
    visited: set[int] = set()
    while current_id is not None:
        if current_id in visited:
            break
        visited.add(current_id)
        folder = get_owned_folder(db, user_id, current_id)
        trail.append(
            BreadcrumbItem(id=folder.id, name=folder.name, workspace=folder.workspace)
        )
        current_id = folder.parent_folder_id
    trail.reverse()
    return trail


def get_folder_tree(db: Session, user_id: int, workspace: str) -> list[FolderTreeNode]:
    ws = validate_workspace(workspace)
    folders = (
        db.query(Folder)
        .filter(
            Folder.user_id == user_id,
            Folder.workspace == ws,
            Folder.is_deleted.is_(False),
        )
        .order_by(Folder.name.asc())
        .all()
    )
    nodes: dict[int, FolderTreeNode] = {
        f.id: FolderTreeNode(
            id=f.id,
            workspace=f.workspace,
            name=f.name,
            parent_folder_id=f.parent_folder_id,
            color=f.color,
            children=[],
        )
        for f in folders
    }
    roots: list[FolderTreeNode] = []
    for f in folders:
        node = nodes[f.id]
        if f.parent_folder_id and f.parent_folder_id in nodes:
            nodes[f.parent_folder_id].children.append(node)
        else:
            roots.append(node)
    return roots


def create_folder(db: Session, user_id: int, payload: FolderCreate) -> FolderResponse:
    ws = validate_workspace(payload.workspace)
    name = payload.name.strip()
    if not name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Folder name cannot be empty.",
        )

    if payload.parent_folder_id is not None:
        parent = get_owned_folder(db, user_id, payload.parent_folder_id)
        if parent.workspace != ws:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Subfolder must belong to the same workspace as its parent folder.",
            )

    _ensure_unique_sibling_name(db, user_id, ws, payload.parent_folder_id, name)

    color = payload.color if payload.color in FOLDER_COLORS else "violet"
    folder = Folder(
        user_id=user_id,
        workspace=ws,
        name=name,
        parent_folder_id=payload.parent_folder_id,
        color=color,
        description=payload.description.strip() if payload.description else None,
    )
    db.add(folder)
    db.commit()
    db.refresh(folder)
    return _enrich_folders(db, user_id, [folder])[0]


def update_folder(
    db: Session, user_id: int, folder_id: int, payload: FolderUpdate
) -> FolderResponse:
    folder = get_owned_folder(db, user_id, folder_id)
    if payload.name is not None:
        new_name = payload.name.strip()
        if not new_name:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Folder name cannot be empty.",
            )
        _ensure_unique_sibling_name(
            db,
            user_id,
            folder.workspace,
            folder.parent_folder_id,
            new_name,
            exclude_folder_id=folder.id,
        )
        folder.name = new_name

    if payload.color is not None and payload.color in FOLDER_COLORS:
        folder.color = payload.color

    if payload.description is not None:
        folder.description = payload.description.strip() or None

    db.commit()
    db.refresh(folder)
    return _enrich_folders(db, user_id, [folder])[0]


def _collect_descendant_ids(db: Session, user_id: int, root_folder_id: int) -> set[int]:
    all_folders = (
        db.query(Folder.id, Folder.parent_folder_id)
        .filter(Folder.user_id == user_id)
        .all()
    )
    children_map: dict[Optional[int], list[int]] = {}
    for fid, pid in all_folders:
        children_map.setdefault(pid, []).append(fid)

    result: set[int] = set()
    stack = [root_folder_id]
    while stack:
        curr = stack.pop()
        if curr in result:
            continue
        result.add(curr)
        stack.extend(children_map.get(curr, []))
    return result


def move_folder(
    db: Session, user_id: int, folder_id: int, payload: FolderMove
) -> FolderResponse:
    folder = get_owned_folder(db, user_id, folder_id)
    target_id = payload.target_parent_id

    if target_id == folder.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot move a folder into itself.",
        )

    if target_id is not None:
        target = get_owned_folder(db, user_id, target_id)
        if target.workspace != folder.workspace:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot move a folder across different workspaces.",
            )
        descendants = _collect_descendant_ids(db, user_id, folder.id)
        if target.id in descendants:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot move a folder into one of its subfolders.",
            )

    _ensure_unique_sibling_name(
        db,
        user_id,
        folder.workspace,
        target_id,
        folder.name,
        exclude_folder_id=folder.id,
    )
    folder.parent_folder_id = target_id
    db.commit()
    db.refresh(folder)
    return _enrich_folders(db, user_id, [folder])[0]


def soft_delete_folder(db: Session, user_id: int, folder_id: int) -> None:
    folder = get_owned_folder(db, user_id, folder_id)
    now = utcnow()
    subtree_ids = _collect_descendant_ids(db, user_id, folder.id)

    # Mark folder and all descendant folders, documents, and notes as deleted
    db.query(Folder).filter(
        Folder.user_id == user_id,
        Folder.id.in_(subtree_ids),
        Folder.is_deleted.is_(False),
    ).update({"is_deleted": True, "deleted_at": now}, synchronize_session=False)

    db.query(Document).filter(
        Document.user_id == user_id,
        Document.folder_id.in_(subtree_ids),
        Document.is_deleted.is_(False),
    ).update({"is_deleted": True, "deleted_at": now}, synchronize_session=False)

    db.query(Note).filter(
        Note.user_id == user_id,
        Note.folder_id.in_(subtree_ids),
        Note.is_deleted.is_(False),
    ).update({"is_deleted": True, "deleted_at": now}, synchronize_session=False)

    existing_trash = (
        db.query(TrashItem)
        .filter(
            TrashItem.user_id == user_id,
            TrashItem.item_type == "folder",
            TrashItem.item_id == folder.id,
        )
        .first()
    )
    if not existing_trash:
        db.add(
            TrashItem(
                user_id=user_id,
                item_type="folder",
                item_id=folder.id,
                item_name=folder.name,
                workspace=folder.workspace,
                original_parent_folder_id=folder.parent_folder_id,
                deleted_at=now,
            )
        )
    db.commit()
