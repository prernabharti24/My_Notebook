from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.common import SearchResultItem
from app.services import search_service
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/api/search", tags=["Search"])


@router.get("", response_model=list[SearchResultItem])
def search(
    q: str = Query(..., min_length=1, max_length=200),
    workspace: Optional[str] = Query(default=None, pattern="^(academics|placement)$"),
    limit: int = Query(default=30, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return search_service.global_search(db, current_user.id, q, workspace, limit)
