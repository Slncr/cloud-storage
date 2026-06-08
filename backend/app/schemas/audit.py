from datetime import datetime

from pydantic import BaseModel


class ActivityLogResponse(BaseModel):
    id: int
    user_id: int | None
    username: str | None
    action: str
    resource_type: str | None
    resource_id: int | None
    resource_name: str | None
    ip_address: str | None
    details: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class OnlineUserResponse(BaseModel):
    id: int
    username: str
    full_name: str
    role: str
    last_seen_at: datetime | None

    model_config = {"from_attributes": True}
