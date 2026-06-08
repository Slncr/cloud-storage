from pathlib import Path

from fastapi import APIRouter, Depends, File as FastAPIFile, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, require_super_admin
from app.database import get_db
from app.schemas.file import FileResponse as FileSchema, FileUploadResponse
from app.services import file_service, preview_service

router = APIRouter(prefix="/files", tags=["files"])


@router.get("/folder/{folder_id}", response_model=list[FileSchema])
def list_files(folder_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    try:
        return file_service.list_folder_files(db, folder_id, current_user)
    except file_service.FileServiceError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))


@router.post("/upload/{folder_id}", response_model=FileUploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_file(
    folder_id: int,
    file: UploadFile = FastAPIFile(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    try:
        record = await file_service.upload_file(db, folder_id, file, current_user)
        return FileUploadResponse(file=record)
    except file_service.FileServiceError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/{file_id}/download")
def download_file(file_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    try:
        record = file_service.get_file_for_download(db, file_id, current_user)
        return FileResponse(
            path=record.storage_path,
            filename=record.original_filename,
            media_type=record.mime_type,
        )
    except file_service.FileServiceError as e:
        status_code = status.HTTP_404_NOT_FOUND if "not found" in str(e).lower() else status.HTTP_403_FORBIDDEN
        raise HTTPException(status_code=status_code, detail=str(e))


@router.get("/{file_id}/preview")
def preview_file(file_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    try:
        record = file_service.get_file_for_preview(db, file_id, current_user)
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
        status_code = status.HTTP_404_NOT_FOUND if "not found" in str(e).lower() else status.HTTP_403_FORBIDDEN
        raise HTTPException(status_code=status_code, detail=str(e))
    except preview_service.PreviewServiceError as e:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(e))


@router.delete("/{file_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_file(
    file_id: int,
    db: Session = Depends(get_db),
    _: object = Depends(require_super_admin),
):
    try:
        file_service.delete_file(db, file_id)
    except file_service.FileServiceError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
