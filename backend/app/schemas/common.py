from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class FavouriteToggleRequest(BaseModel):
    item_type: str = Field(..., pattern="^(folder|document|note)$")
    item_id: int


class FavouriteItemResponse(BaseModel):
    id: int
    item_type: str
    item_id: int
    name: str
    workspace: str
    parent_folder_id: Optional[int] = None
    folder_name: Optional[str] = None
    file_extension: Optional[str] = None
    file_size: Optional[int] = None
    mime_type: Optional[str] = None
    updated_at: datetime
    starred_at: datetime


class TrashItemResponse(BaseModel):
    id: int
    item_type: str
    item_id: int
    item_name: str
    workspace: str
    original_parent_folder_id: Optional[int] = None
    deleted_at: datetime


class SearchResultItem(BaseModel):
    item_type: str  # folder | document | note
    item_id: int
    name: str
    workspace: str
    parent_folder_id: Optional[int] = None
    parent_folder_name: Optional[str] = None
    snippet: Optional[str] = None
    file_extension: Optional[str] = None
    updated_at: datetime


class WorkspaceSummary(BaseModel):
    workspace: str
    folder_count: int
    document_count: int
    note_count: int
    recent_items: list[dict]


class DashboardResponse(BaseModel):
    academics: WorkspaceSummary
    placement: WorkspaceSummary
    recently_opened: list[dict]
    recently_created_folders: list[dict]
    starred_documents: list[dict]
    recent_notes: list[dict]
    total_documents: int
    total_folders: int
    total_notes: int
    storage_used_bytes: int
    storage_limit_bytes: int
