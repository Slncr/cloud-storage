from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from app.core.cookies import REFRESH_COOKIE, clear_auth_cookies, set_auth_cookies
from app.core.dependencies import get_current_user
from app.core.rate_limit import limiter
from app.database import get_db
from app.models.activity_log import ActivityAction
from app.schemas.auth import AuthResponse, LoginRequest
from app.schemas.user import UserResponse
from app.services import audit_service, auth_service

router = APIRouter(prefix="/auth", tags=["auth"])


def _auth_response(response: Response, user, db: Session) -> AuthResponse:
    tokens = auth_service.issue_tokens(db, user)
    set_auth_cookies(response, tokens["access_token"], tokens["refresh_token"])
    return AuthResponse(user=UserResponse.model_validate(user))


@router.post("/login", response_model=AuthResponse)
@limiter.limit("10/minute")
def login(
    request: Request,
    response: Response,
    data: LoginRequest,
    db: Session = Depends(get_db),
):
    try:
        user = auth_service.authenticate_user(db, data.username, data.password)
        audit_service.log_activity(db, ActivityAction.LOGIN, user=user, request=request)
        audit_service.touch_user_activity(db, user)
        return _auth_response(response, user, db)
    except auth_service.AuthError:
        audit_service.log_activity(
            db,
            ActivityAction.LOGIN_FAILED,
            username=data.username,
            request=request,
        )
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")


@router.post("/refresh", response_model=AuthResponse)
@limiter.limit("20/minute")
def refresh(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    refresh_token: str | None = Cookie(None, alias=REFRESH_COOKIE),
):
    if not refresh_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token missing")

    try:
        user, tokens = auth_service.refresh_access_token(db, refresh_token)
        set_auth_cookies(response, tokens["access_token"], tokens["refresh_token"])
        return AuthResponse(user=UserResponse.model_validate(user))
    except auth_service.AuthError:
        clear_auth_cookies(response)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")


@router.get("/me", response_model=UserResponse)
def me(current_user=Depends(get_current_user)):
    return current_user


@router.post("/heartbeat", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("120/minute")
def heartbeat(
    request: Request,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    audit_service.touch_user_activity(db, current_user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    request: Request,
    response: Response,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
    refresh_token: str | None = Cookie(None, alias=REFRESH_COOKIE),
):
    auth_service.revoke_refresh_token(db, refresh_token)
    auth_service.invalidate_user_sessions(db, current_user)
    audit_service.clear_user_activity(db, current_user)
    audit_service.log_activity(db, ActivityAction.LOGOUT, user=current_user, request=request)
    clear_auth_cookies(response)
