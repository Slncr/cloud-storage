import mimetypes
import os
import re
import uuid
from pathlib import Path

from fastapi import UploadFile
from sqlalchemy.orm import Session

from app.config import get_settings
from app.services import preview_service
from app.services.file_validation import FileValidationError, validate_file_content
from app.core.permissions import can_download_file, can_read_file, can_read_folder, can_upload_to_folder, is_super_admin
from app.models.file import File
from app.models.folder import Folder
from app.models.user import User

settings = get_settings()

NOT_FOUND = "Not found"


class FileServiceError(Exception):
    pass


def _sanitize_filename(filename: str) -> str:
    name = os.path.basename(filename)
    name = re.sub(r"[^\w.\- ]", "_", name, flags=re.UNICODE)
    return name[:255] or "unnamed"


def _validate_extension(filename: str) -> str:
    ext = Path(filename).suffix.lstrip(".").lower()
    if ext not in settings.allowed_extensions_set:
        raise FileServiceError(f"File type '.{ext}' is not allowed")
    return ext


def _detect_mime(filename: str) -> str:
    mime_type, _ = mimetypes.guess_type(filename)
    return mime_type or "application/octet-stream"


def _validate_storage_path(storage_path: str) -> str:
    upload_root = os.path.realpath(settings.upload_dir)
    real_path = os.path.realpath(storage_path)
    if real_path != upload_root and not real_path.startswith(upload_root + os.sep):
        raise FileServiceError(NOT_FOUND)
    return real_path


async def upload_file(db: Session, folder_id: int, upload: UploadFile, user: User) -> File:
    folder = db.query(Folder).filter(Folder.id == folder_id).first()
    if not folder:
        raise FileServiceError(NOT_FOUND)

    if not can_upload_to_folder(db, user, folder_id):
        raise FileServiceError(NOT_FOUND)

    if not upload.filename:
        raise FileServiceError("Filename is required")

    safe_name = _sanitize_filename(upload.filename)
    display_name = _sanitize_filename(upload.filename)
    _validate_extension(safe_name)

    storage_name = f"{uuid.uuid4().hex}_{safe_name}"
    storage_path = os.path.join(settings.upload_dir, storage_name)
    os.makedirs(settings.upload_dir, exist_ok=True)

    total = 0
    try:
        with open(storage_path, "wb") as handle:
            while True:
                chunk = await upload.read(1024 * 1024)
                if not chunk:
                    break
                total += len(chunk)
                if total > settings.max_upload_size_bytes:
                    raise FileServiceError(f"File exceeds maximum size of {settings.max_upload_size_mb} MB")
                handle.write(chunk)
    except Exception:
        if os.path.isfile(storage_path):
            os.remove(storage_path)
        raise

    if total == 0:
        if os.path.isfile(storage_path):
            os.remove(storage_path)
        raise FileServiceError("Empty files are not allowed")

    with open(storage_path, "rb") as handle:
        content = handle.read()

    try:
        validate_file_content(content, safe_name)
    except FileValidationError as exc:
        os.remove(storage_path)
        raise FileServiceError(str(exc)) from exc

    mime_type = _detect_mime(safe_name)
    file_record = File(
        name=safe_name,
        original_filename=display_name,
        mime_type=mime_type,
        size=total,
        storage_path=storage_path,
        folder_id=folder_id,
        uploaded_by_id=user.id,
    )
    db.add(file_record)
    db.commit()
    db.refresh(file_record)
    return file_record


def list_folder_files(db: Session, folder_id: int, user: User) -> list[File]:
    folder = db.query(Folder).filter(Folder.id == folder_id).first()
    if not folder:
        raise FileServiceError(NOT_FOUND)

    if not is_super_admin(user) and not can_read_folder(db, user, folder_id):
        raise FileServiceError(NOT_FOUND)

    files = db.query(File).filter(File.folder_id == folder_id).order_by(File.name).all()
    if is_super_admin(user):
        return files
    return [f for f in files if can_read_file(db, user, f)]


def get_file(db: Session, file_id: int) -> File | None:
    return db.query(File).filter(File.id == file_id).first()


def get_file_for_download(db: Session, file_id: int, user: User) -> File:
    file_record = get_file(db, file_id)
    if not file_record or not can_download_file(db, user, file_record):
        raise FileServiceError(NOT_FOUND)
    storage_path = _validate_storage_path(file_record.storage_path)
    if not os.path.isfile(storage_path):
        raise FileServiceError(NOT_FOUND)
    return file_record


def get_file_for_preview(db: Session, file_id: int, user: User) -> File:
    file_record = get_file(db, file_id)
    if not file_record or not can_read_file(db, user, file_record):
        raise FileServiceError(NOT_FOUND)
    storage_path = _validate_storage_path(file_record.storage_path)
    if not os.path.isfile(storage_path):
        raise FileServiceError(NOT_FOUND)
    return file_record


def delete_file(db: Session, file_id: int) -> File:
    file_record = get_file(db, file_id)
    if not file_record:
        raise FileServiceError(NOT_FOUND)

    if os.path.isfile(file_record.storage_path):
        os.remove(file_record.storage_path)

    preview_service.remove_cached_preview(file_id)

    db.delete(file_record)
    db.commit()
    return file_record
