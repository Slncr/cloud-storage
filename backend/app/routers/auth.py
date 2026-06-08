from fastapi import APIRouter, Depends, HTTPException, Request, status
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database import get_db
from app.models.activity_log import ActivityAction
from app.schemas.auth import LoginRequest, RefreshRequest, TokenResponse
from app.schemas.user import UserResponse
from app.services import audit_service, auth_service

router = APIRouter(prefix="/auth", tags=["auth"])
limiter = Limiter(key_func=get_remote_address)


@router.post("/login", response_model=TokenResponse)
@limiter.limit("10/minute")
def login(request: Request, data: LoginRequest, db: Session = Depends(get_db)):
    try:
        user = auth_service.authenticate_user(db, data.username, data.password)
        audit_service.log_activity(db, ActivityAction.LOGIN, user=user, request=request)
        audit_service.touch_user_activity(db, user)
        return auth_service.issue_tokens(user)
    except auth_service.AuthError:
        audit_service.log_activity(
            db,
            ActivityAction.LOGIN_FAILED,
            username=data.username,
            request=request,
        )
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")


@router.post("/refresh", response_model=TokenResponse)
@limiter.limit("20/minute")
def refresh(request: Request, data: RefreshRequest, db: Session = Depends(get_db)):
    try:
        tokens = auth_service.refresh_access_token(db, data.refresh_token)
        return tokens
    except auth_service.AuthError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")


@router.get("/me", response_model=UserResponse)
def me(current_user=Depends(get_current_user)):
    return current_user


@router.post("/heartbeat", status_code=status.HTTP_204_NO_CONTENT)
def heartbeat(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    audit_service.touch_user_activity(db, current_user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    audit_service.clear_user_activity(db, current_user)
