from sqlalchemy import inspect, text
from sqlalchemy.orm import Session

from app.config import get_settings
from app.core.security import hash_password
from app.database import Base, engine
from app.models.user import User, UserRole

settings = get_settings()


def _migrate_schema() -> None:
    Base.metadata.create_all(bind=engine)

    inspector = inspect(engine)
    if "folders" not in inspector.get_table_names():
        return

    columns = {col["name"] for col in inspector.get_columns("folders")}
    if "icon" not in columns:
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE folders ADD COLUMN IF NOT EXISTS icon VARCHAR(32) DEFAULT 'folder'"))

    if "users" in inspector.get_table_names():
        user_columns = {col["name"] for col in inspector.get_columns("users")}
        if "last_seen_at" not in user_columns:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ"))
        if "token_version" not in user_columns:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER DEFAULT 0"))
        with engine.begin() as conn:
            conn.execute(text("UPDATE users SET token_version = 0 WHERE token_version IS NULL"))


def init_database() -> None:
    _migrate_schema()


def ensure_super_admin(db: Session) -> None:
    admin = db.query(User).filter(User.username == settings.superadmin_username).first()
    if admin:
        return

    admin = User(
        username=settings.superadmin_username,
        password_hash=hash_password(settings.superadmin_password),
        full_name="Super Administrator",
        role=UserRole.SUPER_ADMIN,
        is_active=True,
    )
    db.add(admin)
    db.commit()
