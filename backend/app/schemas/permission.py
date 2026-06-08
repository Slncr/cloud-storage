from pydantic import BaseModel


class FolderPermissionCreate(BaseModel):
    user_id: int
    folder_id: int
    can_read: bool = True
    can_write: bool = False
    can_download: bool = True


class FolderPermissionUpdate(BaseModel):
    can_read: bool | None = None
    can_write: bool | None = None
    can_download: bool | None = None


class FolderPermissionResponse(BaseModel):
    id: int
    user_id: int
    folder_id: int
    can_read: bool
    can_write: bool
    can_download: bool

    model_config = {"from_attributes": True}


class FilePermissionCreate(BaseModel):
    user_id: int
    file_id: int
    can_read: bool = True
    can_download: bool = True


class FilePermissionUpdate(BaseModel):
    can_read: bool | None = None
    can_download: bool | None = None


class FilePermissionResponse(BaseModel):
    id: int
    user_id: int
    file_id: int
    can_read: bool
    can_download: bool

    model_config = {"from_attributes": True}


class AllowlistUserEntry(BaseModel):
    user_id: int
    can_read: bool = True
    can_write: bool = False
    can_download: bool = True


class FolderAllowlistSync(BaseModel):
    enabled: bool
    users: list[AllowlistUserEntry] = []


class FileAllowlistSync(BaseModel):
    enabled: bool
    users: list[AllowlistUserEntry] = []
