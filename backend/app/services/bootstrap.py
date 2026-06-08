from sqlalchemy.orm import Session

from app.config import get_settings
from app.core.security import hash_password
from app.database import Base, engine
from app.models.user import User, UserRole

settings = get_settings()


def init_database() -> None:
    Base.metadata.create_all(bind=engine)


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
