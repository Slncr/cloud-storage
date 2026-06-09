from pathlib import Path

from fastapi import APIRouter, Depends, File as FastAPIFile, HTTPException, Request, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, require_super_admin
from app.core.rate_limit import limiter
from app.database import get_db
from app.models.activity_log import ActivityAction
from app.schemas.file import FileResponse as FileSchema, FileUploadResponse
from app.services import audit_service, file_service, preview_service

router = APIRouter(prefix="/files", tags=["files"])


def _not_found() -> HTTPException:
    return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")


@router.get("/folder/{folder_id}", response_model=list[FileSchema])
def list_files(folder_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    try:
        return file_service.list_folder_files(db, folder_id, current_user)
    except file_service.FileServiceError as e:
        if str(e) == file_service.NOT_FOUND:
            raise _not_found() from e
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e)) from e


@router.post("/upload/{folder_id}", response_model=FileUploadResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/hour")
async def upload_file(
    request: Request,
    folder_id: int,
    file: UploadFile = FastAPIFile(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    try:
        record = await file_service.upload_file(db, folder_id, file, current_user)
        audit_service.log_activity(
            db,
            ActivityAction.FILE_UPLOAD,
            user=current_user,
            resource_type="file",
            resource_id=record.id,
            resource_name=record.original_filename,
            request=request,
        )
        return FileUploadResponse(file=record)
    except file_service.FileServiceError as e:
        if str(e) == file_service.NOT_FOUND:
            raise _not_found() from e
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e)) from e


@router.get("/{file_id}/download")
@limiter.limit("60/minute")
def download_file(
    request: Request,
    file_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    try:
        record = file_service.get_file_for_download(db, file_id, current_user)
        audit_service.log_activity(
            db,
            ActivityAction.FILE_DOWNLOAD,
            user=current_user,
            resource_type="file",
            resource_id=record.id,
            resource_name=record.original_filename,
            request=request,
        )
        return FileResponse(
            path=record.storage_path,
            filename=record.original_filename,
            media_type=record.mime_type,
        )
    except file_service.FileServiceError as e:
        raise _not_found() from e


@router.get("/{file_id}/preview")
@limiter.limit("60/minute")
def preview_file(
    request: Request,
    file_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    try:
        record = file_service.get_file_for_preview(db, file_id, current_user)
        audit_service.log_activity(
            db,
            ActivityAction.FILE_PREVIEW,
            user=current_user,
            resource_type="file",
            resource_id=record.id,
            resource_name=record.original_filename,
            request=request,
        )
        preview_path, media_type = preview_service.resolve_preview(record)
        preview_name = (
            f"{Path(record.original_filename).stem}.pdf"
            if preview_service.is_convertible(record.name)
            else record.original_filename
        )
        return FileResponse(
            path=preview_path,
            media_type=media_type,
            content_disposition_type="inline",
            filename=preview_name,
        )
    except file_service.FileServiceError as e:
        raise _not_found() from e
    except preview_service.PreviewServiceError:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Preview unavailable")


@router.delete("/{file_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_file(
    request: Request,
    file_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_super_admin),
):
    try:
        record = file_service.delete_file(db, file_id)
        audit_service.log_activity(
            db,
            ActivityAction.FILE_DELETE,
            user=current_user,
            resource_type="file",
            resource_id=record.id,
            resource_name=record.original_filename,
            request=request,
        )
    except file_service.FileServiceError as e:
        raise _not_found() from e
