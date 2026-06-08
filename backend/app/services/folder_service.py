from sqlalchemy.orm import Session

from app.core.permissions import can_read_folder, is_super_admin
from app.models.folder import Folder
from app.models.user import User
from app.schemas.folder import FolderCreate, FolderTreeNode, FolderUpdate


class FolderServiceError(Exception):
    pass


def _would_create_cycle(db: Session, folder_id: int, new_parent_id: int | None) -> bool:
    if new_parent_id is None:
        return False
    if new_parent_id == folder_id:
        return True

    current_id = new_parent_id
    visited = set()
    while current_id is not None:
        if current_id == folder_id:
            return True
        if current_id in visited:
            return True
        visited.add(current_id)
        parent = db.query(Folder).filter(Folder.id == current_id).first()
        if not parent:
            break
        current_id = parent.parent_id
    return False


def create_folder(db: Session, data: FolderCreate, created_by: User) -> Folder:
    if data.parent_id is not None:
        parent = db.query(Folder).filter(Folder.id == data.parent_id).first()
        if not parent:
            raise FolderServiceError("Parent folder not found")

    folder = Folder(
        name=data.name,
        description=data.description,
        parent_id=data.parent_id,
        created_by_id=created_by.id,
    )
    db.add(folder)
    db.commit()
    db.refresh(folder)
    return folder


def update_folder(db: Session, folder_id: int, data: FolderUpdate) -> Folder:
    folder = db.query(Folder).filter(Folder.id == folder_id).first()
    if not folder:
        raise FolderServiceError("Folder not found")

    if data.parent_id is not None and _would_create_cycle(db, folder_id, data.parent_id):
        raise FolderServiceError("Cannot move folder: would create a cycle")

    if data.parent_id is not None:
        parent = db.query(Folder).filter(Folder.id == data.parent_id).first()
        if not parent:
            raise FolderServiceError("Parent folder not found")

    if data.name is not None:
        folder.name = data.name
    if data.description is not None:
        folder.description = data.description
    if data.parent_id is not None:
        folder.parent_id = data.parent_id

    db.commit()
    db.refresh(folder)
    return folder


def delete_folder(db: Session, folder_id: int) -> None:
    folder = db.query(Folder).filter(Folder.id == folder_id).first()
    if not folder:
        raise FolderServiceError("Folder not found")
    db.delete(folder)
    db.commit()


def get_folder(db: Session, folder_id: int) -> Folder | None:
    return db.query(Folder).filter(Folder.id == folder_id).first()


def list_accessible_folders(db: Session, user: User) -> list[Folder]:
    all_folders = db.query(Folder).order_by(Folder.name).all()
    if is_super_admin(user):
        return all_folders
    return [f for f in all_folders if can_read_folder(db, user, f.id)]


def build_folder_tree(folders: list[Folder]) -> list[FolderTreeNode]:
    nodes = {
        f.id: FolderTreeNode(
            id=f.id,
            name=f.name,
            description=f.description,
            parent_id=f.parent_id,
            children=[],
        )
        for f in folders
    }
    roots = []
    for folder in folders:
        node = nodes[folder.id]
        if folder.parent_id and folder.parent_id in nodes:
            nodes[folder.parent_id].children.append(node)
        else:
            roots.append(node)
    return roots
