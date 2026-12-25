from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class DocumentUpdate(BaseModel):
    original_filename: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)


class DocumentMove(BaseModel):
    target_folder_id: Optional[int] = None
    target_workspace: Optional[str] = Field(default=None, pattern="^(academics|placement)$")


class DocumentResponse(BaseModel):
    id: int
    workspace: str
    folder_id: Optional[int]
    folder_name: Optional[str] = None
    original_filename: str
    mime_type: str
    file_extension: str
    file_size: int
    description: Optional[str]
    is_starred: bool = False
    last_opened_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
