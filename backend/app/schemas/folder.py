from datetime import datetime

from pydantic import BaseModel, Field


class FolderCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=2000)
    parent_id: int | None = None


class FolderUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=2000)
    parent_id: int | None = None


class FolderResponse(BaseModel):
    id: int
    name: str
    description: str | None
    parent_id: int | None
    created_by_id: int | None
    created_at: datetime

    model_config = {"from_attributes": True}


class FolderTreeNode(BaseModel):
    id: int
    name: str
    description: str | None
    parent_id: int | None
    children: list["FolderTreeNode"] = []

    model_config = {"from_attributes": True}
