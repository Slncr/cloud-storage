from datetime import datetime

from pydantic import BaseModel


class FileResponse(BaseModel):
    id: int
    name: str
    original_filename: str
    mime_type: str
    size: int
    folder_id: int
    uploaded_by_id: int | None
    created_at: datetime

    model_config = {"from_attributes": True}


class FileUploadResponse(BaseModel):
    file: FileResponse
    message: str = "File uploaded successfully"
