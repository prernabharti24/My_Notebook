from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class NoteCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    workspace: str = Field(..., pattern="^(academics|placement)$")
    folder_id: Optional[int] = None
    content_html: str = ""


class NoteUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    content_html: Optional[str] = None
    folder_id: Optional[int] = None
    workspace: Optional[str] = Field(default=None, pattern="^(academics|placement)$")


class NoteResponse(BaseModel):
    id: int
    workspace: str
    folder_id: Optional[int]
    folder_name: Optional[str] = None
    title: str
    content_html: str
    content_text: str
    is_starred: bool = False
    last_opened_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
