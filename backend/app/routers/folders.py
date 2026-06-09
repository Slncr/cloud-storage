from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, require_super_admin
from app.core.permissions import can_read_folder
from app.database import get_db
from app.models.activity_log import ActivityAction
from app.schemas.folder import FolderCreate, FolderResponse, FolderTreeNode, FolderUpdate
from app.services import audit_service, folder_service

router = APIRouter(prefix="/folders", tags=["folders"])


def _not_found() -> HTTPException:
    return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")


@router.get("/tree", response_model=list[FolderTreeNode])
def get_folder_tree(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    folders = folder_service.list_accessible_folders(db, current_user)
    favorite_ids = folder_service.get_user_favorite_ids(db, current_user.id)
    return folder_service.build_folder_tree(folders, favorite_ids)


@router.get("/favorites", response_model=list[FolderResponse])
def get_favorites(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    return folder_service.list_favorite_folders(db, current_user)


@router.get("/{folder_id}", response_model=FolderResponse)
def get_folder(folder_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    folder = folder_service.get_folder(db, folder_id)
    if not folder or not can_read_folder(db, current_user, folder_id):
        raise _not_found()
    return folder


@router.post("", response_model=FolderResponse, status_code=status.HTTP_201_CREATED)
def create_folder(
    request: Request,
    data: FolderCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_super_admin),
):
    try:
        folder = folder_service.create_folder(db, data, current_user)
        audit_service.log_activity(
            db,
            ActivityAction.FOLDER_CREATE,
            user=current_user,
            resource_type="folder",
            resource_id=folder.id,
            resource_name=folder.name,
            request=request,
        )
        return folder
    except folder_service.FolderServiceError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e)) from e


@router.patch("/{folder_id}", response_model=FolderResponse)
def update_folder(
    request: Request,
    folder_id: int,
    data: FolderUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_super_admin),
):
    try:
        folder = folder_service.update_folder(db, folder_id, data)
        audit_service.log_activity(
            db,
            ActivityAction.FOLDER_UPDATE,
            user=current_user,
            resource_type="folder",
            resource_id=folder.id,
            resource_name=folder.name,
            request=request,
        )
        return folder
    except folder_service.FolderServiceError as e:
        if str(e) == folder_service.NOT_FOUND:
            raise _not_found() from e
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e)) from e


@router.delete("/{folder_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_folder(
    request: Request,
    folder_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_super_admin),
):
    try:
        folder = folder_service.delete_folder(db, folder_id)
        audit_service.log_activity(
            db,
            ActivityAction.FOLDER_DELETE,
            user=current_user,
            resource_type="folder",
            resource_id=folder.id,
            resource_name=folder.name,
            request=request,
        )
    except folder_service.FolderServiceError as e:
        raise _not_found() from e


@router.post("/{folder_id}/favorite", status_code=status.HTTP_204_NO_CONTENT)
def add_favorite(
    folder_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    try:
        folder_service.add_favorite(db, current_user, folder_id)
    except folder_service.FolderServiceError as e:
        raise _not_found() from e


@router.delete("/{folder_id}/favorite", status_code=status.HTTP_204_NO_CONTENT)
def remove_favorite(
    folder_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    try:
        folder_service.remove_favorite(db, current_user, folder_id)
    except folder_service.FolderServiceError as e:
        raise _not_found() from e
