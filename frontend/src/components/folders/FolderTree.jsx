import FolderTreeNode from './FolderTreeNode';
import './FolderTree.css';

export default function FolderTree({ tree, selectedId, onSelect }) {
  if (!tree || tree.length === 0) {
    return <p className="folder-tree__empty">Нет доступных разделов</p>;
  }

  return (
    <div className="folder-tree">
      {tree.map((node) => (
        <FolderTreeNode
          key={node.id}
          node={node}
          selectedId={selectedId}
          onSelect={onSelect}
          depth={0}
        />
      ))}
    </div>
  );
}
