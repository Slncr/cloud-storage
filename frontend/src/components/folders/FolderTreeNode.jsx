import { useState } from 'react';
import FolderIcon from './FolderIcon';
import './FolderTree.css';

export default function FolderTreeNode({
  node,
  selectedId,
  onSelect,
  onOpen,
  onToggleFavorite,
  depth,
}) {
  const [expanded, setExpanded] = useState(depth < 2);
  const hasChildren = node.children && node.children.length > 0;
  const isSelected = selectedId === node.id;

  function handleClick() {
    onSelect?.(node);
  }

  function handleDoubleClick() {
    if (onOpen) onOpen(node);
    else onSelect?.(node);
  }

  function handleFavorite(e) {
    e.stopPropagation();
    onToggleFavorite?.(node);
  }

  return (
    <div className="folder-tree__node">
      <div
        className={`folder-tree__item ${isSelected ? 'folder-tree__item--selected' : ''}`}
        style={{ paddingLeft: `${depth * 14 + 6}px` }}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        title={onOpen ? 'Двойной клик — открыть' : node.name}
      >
        {hasChildren ? (
          <button
            type="button"
            className="folder-tree__toggle"
            onClick={(e) => {
              e.stopPropagation();
              setExpanded(!expanded);
            }}
            aria-label={expanded ? 'Свернуть' : 'Развернуть'}
          >
            <span className={`folder-tree__chevron ${expanded ? 'folder-tree__chevron--open' : ''}`} />
          </button>
        ) : (
          <span className="folder-tree__toggle-placeholder" />
        )}
        <FolderIcon icon={node.icon} size="sm" />
        <span className="folder-tree__name">{node.name}</span>
        {onToggleFavorite && (
          <button
            type="button"
            className={`folder-tree__star ${node.is_favorite ? 'folder-tree__star--active' : ''}`}
            onClick={handleFavorite}
            title={node.is_favorite ? 'Убрать из избранного' : 'В избранное'}
          >
            ★
          </button>
        )}
      </div>
      {hasChildren && expanded && (
        <div className="folder-tree__children">
          {node.children.map((child) => (
            <FolderTreeNode
              key={child.id}
              node={child}
              selectedId={selectedId}
              onSelect={onSelect}
              onOpen={onOpen}
              onToggleFavorite={onToggleFavorite}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
