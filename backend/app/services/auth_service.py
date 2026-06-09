from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.config import get_settings
from app.core.security import (
    TOKEN_TYPE_REFRESH,
    create_access_token,
    create_refresh_token,
    create_token_jti,
    decode_token,
    hash_token,
    verify_password,
)
from app.models.refresh_token import RefreshToken
from app.models.user import User

settings = get_settings()


class AuthError(Exception):
    pass


def authenticate_user(db: Session, username: str, password: str) -> User:
    user = db.query(User).filter(User.username == username).first()
    if not user or not user.is_active:
        raise AuthError("Invalid credentials")
    if not verify_password(password, user.password_hash):
        raise AuthError("Invalid credentials")
    return user


def increment_token_version(db: Session, user: User) -> None:
    user.token_version = (user.token_version or 0) + 1
    db.commit()


def _store_refresh_token(db: Session, user: User, refresh_token: str, jti: str) -> None:
    expires_at = datetime.now(timezone.utc) + timedelta(days=settings.refresh_token_expire_days)
    record = RefreshToken(
        jti=jti,
        user_id=user.id,
        token_hash=hash_token(refresh_token),
        expires_at=expires_at,
    )
    db.add(record)
    db.commit()


def issue_tokens(db: Session, user: User) -> dict[str, str]:
    jti = create_token_jti()
    access_token = create_access_token(user.username, user.token_version or 0)
    refresh_token = create_refresh_token(user.username, jti)
    _store_refresh_token(db, user, refresh_token, jti)
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
    }


def refresh_access_token(db: Session, refresh_token: str) -> tuple[User, dict[str, str]]:
    payload = decode_token(refresh_token, TOKEN_TYPE_REFRESH)
    if not payload:
        raise AuthError("Invalid refresh token")

    jti = payload.get("jti")
    username = payload.get("sub")
    if not jti or not username:
        raise AuthError("Invalid refresh token")

    record = db.query(RefreshToken).filter(RefreshToken.jti == jti).first()
    if not record:
        raise AuthError("Invalid refresh token")

    user = db.query(User).filter(User.id == record.user_id).first()
    if not user or not user.is_active:
        raise AuthError("Invalid refresh token")

    if record.revoked_at is not None:
        # Concurrent refresh from multiple tabs — not a theft attempt.
        grace = datetime.now(timezone.utc) - record.revoked_at
        if grace.total_seconds() > 30:
            revoke_all_user_tokens(db, user)
            increment_token_version(db, user)
        raise AuthError("Invalid refresh token")

    if record.expires_at < datetime.now(timezone.utc):
        raise AuthError("Invalid refresh token")

    if record.token_hash != hash_token(refresh_token):
        raise AuthError("Invalid refresh token")

    record.revoked_at = datetime.now(timezone.utc)
    db.commit()

    return user, issue_tokens(db, user)


def revoke_refresh_token(db: Session, refresh_token: str | None) -> None:
    if not refresh_token:
        return

    payload = decode_token(refresh_token, TOKEN_TYPE_REFRESH)
    if not payload:
        return

    jti = payload.get("jti")
    if not jti:
        return

    record = db.query(RefreshToken).filter(RefreshToken.jti == jti).first()
    if record and record.revoked_at is None:
        record.revoked_at = datetime.now(timezone.utc)
        db.commit()


def revoke_all_user_tokens(db: Session, user: User) -> None:
    now = datetime.now(timezone.utc)
    (
        db.query(RefreshToken)
        .filter(RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None))
        .update({"revoked_at": now})
    )
    db.commit()


def invalidate_user_sessions(db: Session, user: User) -> None:
    revoke_all_user_tokens(db, user)
    increment_token_version(db, user)


def purge_expired_refresh_tokens(db: Session) -> None:
    cutoff = datetime.now(timezone.utc) - timedelta(days=30)
    (
        db.query(RefreshToken)
        .filter(RefreshToken.expires_at < datetime.now(timezone.utc))
        .delete()
    )
    (
        db.query(RefreshToken)
        .filter(RefreshToken.revoked_at.isnot(None), RefreshToken.revoked_at < cutoff)
        .delete()
    )
    db.commit()
