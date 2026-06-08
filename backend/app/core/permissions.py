from sqlalchemy.orm import Session

from app.models.file import File
from app.models.folder import Folder
from app.models.permission import FilePermission, FolderPermission
from app.models.user import User, UserRole


class PermissionAction:
    READ = "read"
    WRITE = "write"
    DOWNLOAD = "download"


def is_super_admin(user: User) -> bool:
    return user.role == UserRole.SUPER_ADMIN and user.is_active


def _get_folder_permission(db: Session, user_id: int, folder_id: int) -> FolderPermission | None:
    return (
        db.query(FolderPermission)
        .filter(FolderPermission.user_id == user_id, FolderPermission.folder_id == folder_id)
        .first()
    )


def _get_file_permission(db: Session, user_id: int, file_id: int) -> FilePermission | None:
    return (
        db.query(FilePermission)
        .filter(FilePermission.user_id == user_id, FilePermission.file_id == file_id)
        .first()
    )


def _folder_is_restricted(db: Session, folder_id: int) -> bool:
    return (
        db.query(FolderPermission)
        .filter(FolderPermission.folder_id == folder_id)
        .first()
        is not None
    )


def _file_is_restricted(db: Session, file_id: int) -> bool:
    return (
        db.query(FilePermission)
        .filter(FilePermission.file_id == file_id)
        .first()
        is not None
    )


def _get_ancestor_folder_ids(db: Session, folder_id: int) -> list[int]:
    ids = []
    current_id = folder_id
    while current_id is not None:
        ids.append(current_id)
        folder = db.query(Folder).filter(Folder.id == current_id).first()
        if not folder:
            break
        current_id = folder.parent_id
    return ids


def _role_allows_action(user: User, action: str) -> bool:
    if user.role == UserRole.VIEWER:
        return action in (PermissionAction.READ, PermissionAction.DOWNLOAD)
    if user.role == UserRole.UPLOADER:
        return action in (PermissionAction.READ, PermissionAction.WRITE, PermissionAction.DOWNLOAD)
    return False


def _apply_folder_allow(perm: FolderPermission, action: str) -> bool:
    if action == PermissionAction.READ:
        return perm.can_read
    if action == PermissionAction.WRITE:
        return perm.can_write
    if action == PermissionAction.DOWNLOAD:
        return perm.can_download
    return False


def _check_folder_chain(db: Session, user: User, folder_id: int, action: str) -> bool:
    if is_super_admin(user):
        return True

    if not _role_allows_action(user, action):
        return False

    for ancestor_id in _get_ancestor_folder_ids(db, folder_id):
        if not _folder_is_restricted(db, ancestor_id):
            continue

        perm = _get_folder_permission(db, user.id, ancestor_id)
        if not perm or not _apply_folder_allow(perm, action):
            return False

    return True


def can_read_folder(db: Session, user: User, folder_id: int) -> bool:
    return _check_folder_chain(db, user, folder_id, PermissionAction.READ)


def can_write_folder(db: Session, user: User, folder_id: int) -> bool:
    if is_super_admin(user):
        return True
    if user.role != UserRole.UPLOADER:
        return False
    return _check_folder_chain(db, user, folder_id, PermissionAction.WRITE)


def can_download_folder(db: Session, user: User, folder_id: int) -> bool:
    return _check_folder_chain(db, user, folder_id, PermissionAction.DOWNLOAD)


def can_read_file(db: Session, user: User, file_record: File) -> bool:
    if is_super_admin(user):
        return True

    if _file_is_restricted(db, file_record.id):
        file_perm = _get_file_permission(db, user.id, file_record.id)
        return bool(file_perm and file_perm.can_read)

    return can_read_folder(db, user, file_record.folder_id)


def can_download_file(db: Session, user: User, file_record: File) -> bool:
    if is_super_admin(user):
        return True

    if _file_is_restricted(db, file_record.id):
        file_perm = _get_file_permission(db, user.id, file_record.id)
        return bool(file_perm and file_perm.can_download)

    return can_download_folder(db, user, file_record.folder_id)


def can_upload_to_folder(db: Session, user: User, folder_id: int) -> bool:
    if is_super_admin(user):
        return True
    if user.role != UserRole.UPLOADER:
        return False
    return can_write_folder(db, user, folder_id)
