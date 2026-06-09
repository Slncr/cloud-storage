from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.user import User, UserRole
from app.schemas.user import UserCreate, UserUpdate
from app.services import auth_service


class UserServiceError(Exception):
    pass


def list_users(db: Session) -> list[User]:
    return db.query(User).order_by(User.created_at.desc()).all()


def get_user(db: Session, user_id: int) -> User | None:
    return db.query(User).filter(User.id == user_id).first()


def create_user(db: Session, data: UserCreate) -> User:
    existing = db.query(User).filter(User.username == data.username).first()
    if existing:
        raise UserServiceError("Username already exists")

    user = User(
        username=data.username,
        password_hash=hash_password(data.password),
        full_name=data.full_name,
        role=data.role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def update_user(db: Session, user_id: int, data: UserUpdate) -> User:
    user = get_user(db, user_id)
    if not user:
        raise UserServiceError("User not found")

    session_invalidated = False

    if data.full_name is not None:
        user.full_name = data.full_name
    if data.role is not None and data.role != user.role:
        user.role = data.role
        session_invalidated = True
    if data.is_active is not None and data.is_active != user.is_active:
        user.is_active = data.is_active
        session_invalidated = True
    if data.password:
        user.password_hash = hash_password(data.password)
        session_invalidated = True

    db.commit()
    db.refresh(user)

    if session_invalidated:
        auth_service.invalidate_user_sessions(db, user)

    return user


def delete_user(db: Session, user_id: int, current_user_id: int) -> User:
    if user_id == current_user_id:
        raise UserServiceError("Cannot delete yourself")

    user = get_user(db, user_id)
    if not user:
        raise UserServiceError("User not found")

    if user.role == UserRole.SUPER_ADMIN:
        admin_count = db.query(User).filter(User.role == UserRole.SUPER_ADMIN, User.is_active == True).count()
        if admin_count <= 1:
            raise UserServiceError("Cannot delete the last super admin")

    auth_service.invalidate_user_sessions(db, user)
    db.delete(user)
    db.commit()
    return user
