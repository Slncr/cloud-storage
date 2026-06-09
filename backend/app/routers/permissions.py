from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.dependencies import require_super_admin
from app.database import get_db
from app.models.activity_log import ActivityAction
from app.services import audit_service
from app.schemas.permission import (
    FileAllowlistSync,
    FilePermissionCreate,
    FilePermissionResponse,
    FilePermissionUpdate,
    FolderAllowlistSync,
    FolderPermissionCreate,
    FolderPermissionResponse,
    FolderPermissionUpdate,
)
from app.services import permission_service

router = APIRouter(prefix="/permissions", tags=["permissions"])


@router.get("/folders", response_model=list[FolderPermissionResponse])
def list_folder_permissions(
    folder_id: int | None = None,
    db: Session = Depends(get_db),
    _: object = Depends(require_super_admin),
):
    return permission_service.list_folder_permissions(db, folder_id)


@router.post("/folders", response_model=FolderPermissionResponse, status_code=status.HTTP_201_CREATED)
def create_folder_permission(
    data: FolderPermissionCreate,
    db: Session = Depends(get_db),
    _: object = Depends(require_super_admin),
):
    try:
        return permission_service.create_folder_permission(db, data)
    except permission_service.PermissionServiceError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.patch("/folders/{perm_id}", response_model=FolderPermissionResponse)
def update_folder_permission(
    perm_id: int,
    data: FolderPermissionUpdate,
    db: Session = Depends(get_db),
    _: object = Depends(require_super_admin),
):
    try:
        return permission_service.update_folder_permission(db, perm_id, data)
    except permission_service.PermissionServiceError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.delete("/folders/{perm_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_folder_permission(
    perm_id: int,
    db: Session = Depends(get_db),
    _: object = Depends(require_super_admin),
):
    try:
        permission_service.delete_folder_permission(db, perm_id)
    except permission_service.PermissionServiceError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.get("/files", response_model=list[FilePermissionResponse])
def list_file_permissions(
    file_id: int | None = None,
    db: Session = Depends(get_db),
    _: object = Depends(require_super_admin),
):
    return permission_service.list_file_permissions(db, file_id)


@router.post("/files", response_model=FilePermissionResponse, status_code=status.HTTP_201_CREATED)
def create_file_permission(
    data: FilePermissionCreate,
    db: Session = Depends(get_db),
    _: object = Depends(require_super_admin),
):
    try:
        return permission_service.create_file_permission(db, data)
    except permission_service.PermissionServiceError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.patch("/files/{perm_id}", response_model=FilePermissionResponse)
def update_file_permission(
    perm_id: int,
    data: FilePermissionUpdate,
    db: Session = Depends(get_db),
    _: object = Depends(require_super_admin),
):
    try:
        return permission_service.update_file_permission(db, perm_id, data)
    except permission_service.PermissionServiceError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.delete("/files/{perm_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_file_permission(
    perm_id: int,
    db: Session = Depends(get_db),
    _: object = Depends(require_super_admin),
):
    try:
        permission_service.delete_file_permission(db, perm_id)
    except permission_service.PermissionServiceError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.put("/folders/{folder_id}/allowlist", response_model=list[FolderPermissionResponse])
def sync_folder_allowlist(
    request: Request,
    folder_id: int,
    data: FolderAllowlistSync,
    db: Session = Depends(get_db),
    current_user=Depends(require_super_admin),
):
    try:
        result = permission_service.sync_folder_allowlist(db, folder_id, data.enabled, data.users)
        audit_service.log_activity(
            db,
            ActivityAction.PERMISSION_CHANGE,
            user=current_user,
            resource_type="folder",
            resource_id=folder_id,
            resource_name=f"allowlist:{'on' if data.enabled else 'off'}",
            request=request,
        )
        return result
    except permission_service.PermissionServiceError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.put("/files/{file_id}/allowlist", response_model=list[FilePermissionResponse])
def sync_file_allowlist(
    request: Request,
    file_id: int,
    data: FileAllowlistSync,
    db: Session = Depends(get_db),
    current_user=Depends(require_super_admin),
):
    try:
        result = permission_service.sync_file_allowlist(db, file_id, data.enabled, data.users)
        audit_service.log_activity(
            db,
            ActivityAction.PERMISSION_CHANGE,
            user=current_user,
            resource_type="file",
            resource_id=file_id,
            resource_name=f"allowlist:{'on' if data.enabled else 'off'}",
            request=request,
        )
        return result
    except permission_service.PermissionServiceError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
