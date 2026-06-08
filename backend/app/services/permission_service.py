from sqlalchemy.orm import Session

from app.models.file import File
from app.models.folder import Folder
from app.models.permission import FilePermission, FolderPermission
from app.models.user import User
from app.schemas.permission import (
    FilePermissionCreate,
    FilePermissionUpdate,
    FolderPermissionCreate,
    FolderPermissionUpdate,
)


class PermissionServiceError(Exception):
    pass


def list_folder_permissions(db: Session, folder_id: int | None = None) -> list[FolderPermission]:
    query = db.query(FolderPermission)
    if folder_id is not None:
        query = query.filter(FolderPermission.folder_id == folder_id)
    return query.all()


def create_folder_permission(db: Session, data: FolderPermissionCreate) -> FolderPermission:
    user = db.query(User).filter(User.id == data.user_id).first()
    folder = db.query(Folder).filter(Folder.id == data.folder_id).first()
    if not user:
        raise PermissionServiceError("User not found")
    if not folder:
        raise PermissionServiceError("Folder not found")

    existing = (
        db.query(FolderPermission)
        .filter(
            FolderPermission.user_id == data.user_id,
            FolderPermission.folder_id == data.folder_id,
        )
        .first()
    )
    if existing:
        raise PermissionServiceError("Permission already exists for this user and folder")

    perm = FolderPermission(
        user_id=data.user_id,
        folder_id=data.folder_id,
        can_read=data.can_read,
        can_write=data.can_write,
        can_download=data.can_download,
    )
    db.add(perm)
    db.commit()
    db.refresh(perm)
    return perm


def update_folder_permission(db: Session, perm_id: int, data: FolderPermissionUpdate) -> FolderPermission:
    perm = db.query(FolderPermission).filter(FolderPermission.id == perm_id).first()
    if not perm:
        raise PermissionServiceError("Permission not found")

    if data.can_read is not None:
        perm.can_read = data.can_read
    if data.can_write is not None:
        perm.can_write = data.can_write
    if data.can_download is not None:
        perm.can_download = data.can_download

    db.commit()
    db.refresh(perm)
    return perm


def delete_folder_permission(db: Session, perm_id: int) -> None:
    perm = db.query(FolderPermission).filter(FolderPermission.id == perm_id).first()
    if not perm:
        raise PermissionServiceError("Permission not found")
    db.delete(perm)
    db.commit()


def list_file_permissions(db: Session, file_id: int | None = None) -> list[FilePermission]:
    query = db.query(FilePermission)
    if file_id is not None:
        query = query.filter(FilePermission.file_id == file_id)
    return query.all()


def create_file_permission(db: Session, data: FilePermissionCreate) -> FilePermission:
    user = db.query(User).filter(User.id == data.user_id).first()
    file_record = db.query(File).filter(File.id == data.file_id).first()
    if not user:
        raise PermissionServiceError("User not found")
    if not file_record:
        raise PermissionServiceError("File not found")

    existing = (
        db.query(FilePermission)
        .filter(
            FilePermission.user_id == data.user_id,
            FilePermission.file_id == data.file_id,
        )
        .first()
    )
    if existing:
        raise PermissionServiceError("Permission already exists for this user and file")

    perm = FilePermission(
        user_id=data.user_id,
        file_id=data.file_id,
        can_read=data.can_read,
        can_download=data.can_download,
    )
    db.add(perm)
    db.commit()
    db.refresh(perm)
    return perm


def update_file_permission(db: Session, perm_id: int, data: FilePermissionUpdate) -> FilePermission:
    perm = db.query(FilePermission).filter(FilePermission.id == perm_id).first()
    if not perm:
        raise PermissionServiceError("Permission not found")

    if data.can_read is not None:
        perm.can_read = data.can_read
    if data.can_download is not None:
        perm.can_download = data.can_download

    db.commit()
    db.refresh(perm)
    return perm


def delete_file_permission(db: Session, perm_id: int) -> None:
    perm = db.query(FilePermission).filter(FilePermission.id == perm_id).first()
    if not perm:
        raise PermissionServiceError("Permission not found")
    db.delete(perm)
    db.commit()
