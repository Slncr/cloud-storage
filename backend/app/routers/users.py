from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, require_super_admin
from app.database import get_db
from app.models.activity_log import ActivityAction
from app.schemas.user import UserCreate, UserResponse, UserUpdate
from app.services import audit_service, user_service

router = APIRouter(prefix="/users", tags=["users"])


@router.get("", response_model=list[UserResponse])
def list_users(
    db: Session = Depends(get_db),
    _: object = Depends(require_super_admin),
):
    return user_service.list_users(db)


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(
    request: Request,
    data: UserCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_super_admin),
):
    try:
        user = user_service.create_user(db, data)
        audit_service.log_activity(
            db,
            ActivityAction.USER_CREATE,
            user=current_user,
            resource_type="user",
            resource_id=user.id,
            resource_name=user.username,
            request=request,
        )
        return user
    except user_service.UserServiceError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e)) from e


@router.patch("/{user_id}", response_model=UserResponse)
def update_user(
    request: Request,
    user_id: int,
    data: UserUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_super_admin),
):
    try:
        user = user_service.update_user(db, user_id, data)
        audit_service.log_activity(
            db,
            ActivityAction.USER_UPDATE,
            user=current_user,
            resource_type="user",
            resource_id=user.id,
            resource_name=user.username,
            request=request,
        )
        return user
    except user_service.UserServiceError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e)) from e


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    request: Request,
    user_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
    _: object = Depends(require_super_admin),
):
    try:
        user = user_service.delete_user(db, user_id, current_user.id)
        audit_service.log_activity(
            db,
            ActivityAction.USER_DELETE,
            user=current_user,
            resource_type="user",
            resource_id=user.id,
            resource_name=user.username,
            request=request,
        )
    except user_service.UserServiceError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e)) from e
