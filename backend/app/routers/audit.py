from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.dependencies import require_super_admin
from app.database import get_db
from app.schemas.audit import ActivityLogResponse, OnlineUserResponse
from app.services import audit_service

router = APIRouter(prefix="/audit", tags=["audit"])


@router.get("/logs", response_model=list[ActivityLogResponse])
def get_activity_logs(
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    action: str | None = None,
    db: Session = Depends(get_db),
    _: object = Depends(require_super_admin),
):
    return audit_service.list_activity_logs(db, limit=limit, offset=offset, action=action)


@router.get("/online", response_model=list[OnlineUserResponse])
def get_online_users(
    db: Session = Depends(get_db),
    _: object = Depends(require_super_admin),
):
    return audit_service.get_online_users(db)
