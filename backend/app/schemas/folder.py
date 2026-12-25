from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class FolderCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    workspace: str = Field(..., pattern="^(academics|placement)$")
    parent_folder_id: Optional[int] = None
    color: str = Field(default="violet", max_length=32)
    description: Optional[str] = Field(default=None, max_length=2000)


class FolderUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    color: Optional[str] = Field(default=None, max_length=32)
    description: Optional[str] = Field(default=None, max_length=2000)


class FolderMove(BaseModel):
    target_parent_id: Optional[int] = None


class BreadcrumbItem(BaseModel):
    id: int
    name: str
    workspace: str


class FolderResponse(BaseModel):
    id: int
    workspace: str
    name: str
    parent_folder_id: Optional[int]
    color: str
    description: Optional[str]
    is_starred: bool = False
    subfolder_count: int = 0
    document_count: int = 0
    note_count: int = 0
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class FolderTreeNode(BaseModel):
    id: int
    workspace: str
    name: str
    parent_folder_id: Optional[int]
    color: str
    children: list["FolderTreeNode"] = Field(default_factory=list)
