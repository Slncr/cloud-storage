from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.config import get_settings
from app.models.activity_log import ActivityLog
from app.models.user import User

settings = get_settings()


def _client_ip(request) -> str | None:
    if request is None:
        return None
    if settings.trust_proxy_headers:
        real_ip = request.headers.get("x-real-ip")
        if real_ip:
            return real_ip.strip()
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            return forwarded.split(",")[0].strip()
    if request.client:
        return request.client.host
    return None


def log_activity(
    db: Session,
    action: str,
    *,
    user: User | None = None,
    username: str | None = None,
    resource_type: str | None = None,
    resource_id: int | None = None,
    resource_name: str | None = None,
    request=None,
    details: str | None = None,
) -> ActivityLog:
    entry = ActivityLog(
        user_id=user.id if user else None,
        username=username or (user.username if user else None),
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        resource_name=resource_name,
        ip_address=_client_ip(request),
        details=details,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


def touch_user_activity(db: Session, user: User) -> None:
    now = datetime.now(timezone.utc)
    if user.last_seen_at and (now - user.last_seen_at).total_seconds() < 60:
        return
    user.last_seen_at = now
    db.commit()


def clear_user_activity(db: Session, user: User) -> None:
    user.last_seen_at = None
    db.commit()


def list_activity_logs(
    db: Session,
    *,
    limit: int = 100,
    offset: int = 0,
    action: str | None = None,
) -> list[ActivityLog]:
    query = db.query(ActivityLog).order_by(ActivityLog.created_at.desc())
    if action:
        query = query.filter(ActivityLog.action == action)
    return query.offset(offset).limit(limit).all()


def get_online_users(db: Session) -> list[User]:
    threshold = datetime.now(timezone.utc) - timedelta(minutes=settings.online_timeout_minutes)
    return (
        db.query(User)
        .filter(User.is_active == True, User.last_seen_at >= threshold)
        .order_by(User.last_seen_at.desc())
        .all()
    )
