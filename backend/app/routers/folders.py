from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, require_super_admin
from app.core.permissions import can_read_folder
from app.database import get_db
from app.schemas.folder import FolderCreate, FolderResponse, FolderTreeNode, FolderUpdate
from app.services import folder_service

router = APIRouter(prefix="/folders", tags=["folders"])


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
    if not folder:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Folder not found")
    if not can_read_folder(db, current_user, folder_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    return folder


@router.post("", response_model=FolderResponse, status_code=status.HTTP_201_CREATED)
def create_folder(
    data: FolderCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_super_admin),
):
    try:
        return folder_service.create_folder(db, data, current_user)
    except folder_service.FolderServiceError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.patch("/{folder_id}", response_model=FolderResponse)
def update_folder(
    folder_id: int,
    data: FolderUpdate,
    db: Session = Depends(get_db),
    _: object = Depends(require_super_admin),
):
    try:
        return folder_service.update_folder(db, folder_id, data)
    except folder_service.FolderServiceError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.delete("/{folder_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_folder(
    folder_id: int,
    db: Session = Depends(get_db),
    _: object = Depends(require_super_admin),
):
    try:
        folder_service.delete_folder(db, folder_id)
    except folder_service.FolderServiceError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.post("/{folder_id}/favorite", status_code=status.HTTP_204_NO_CONTENT)
def add_favorite(
    folder_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    try:
        folder_service.add_favorite(db, current_user, folder_id)
    except folder_service.FolderServiceError as e:
        status_code = status.HTTP_404_NOT_FOUND if "not found" in str(e).lower() else status.HTTP_403_FORBIDDEN
        raise HTTPException(status_code=status_code, detail=str(e))


@router.delete("/{folder_id}/favorite", status_code=status.HTTP_204_NO_CONTENT)
def remove_favorite(
    folder_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    try:
        folder_service.remove_favorite(db, current_user, folder_id)
    except folder_service.FolderServiceError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
