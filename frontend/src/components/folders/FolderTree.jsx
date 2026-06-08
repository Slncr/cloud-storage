import FolderTreeNode from './FolderTreeNode';
import './FolderTree.css';

export default function FolderTree({
  tree,
  selectedId,
  onSelect,
  onOpen,
  onToggleFavorite,
  emptyMessage = 'Нет доступных разделов',
}) {
  if (!tree || tree.length === 0) {
    return <p className="folder-tree__empty">{emptyMessage}</p>;
  }

  return (
    <div className="folder-tree">
      {tree.map((node) => (
        <FolderTreeNode
          key={node.id}
          node={node}
          selectedId={selectedId}
          onSelect={onSelect}
          onOpen={onOpen}
          onToggleFavorite={onToggleFavorite}
          depth={0}
        />
      ))}
    </div>
  );
}
