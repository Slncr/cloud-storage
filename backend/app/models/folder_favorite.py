from sqlalchemy import ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class FolderFavorite(Base):
    __tablename__ = "folder_favorites"
    __table_args__ = (UniqueConstraint("user_id", "folder_id", name="uq_folder_favorite"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    folder_id: Mapped[int] = mapped_column(ForeignKey("folders.id", ondelete="CASCADE"))

    user = relationship("User", back_populates="folder_favorites")
    folder = relationship("Folder", back_populates="favorites")
