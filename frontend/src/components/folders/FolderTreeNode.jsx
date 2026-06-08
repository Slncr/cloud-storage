import { useState } from 'react';
import './FolderTree.css';

export default function FolderTreeNode({ node, selectedId, onSelect, depth }) {
  const [expanded, setExpanded] = useState(depth < 2);
  const hasChildren = node.children && node.children.length > 0;
  const isSelected = selectedId === node.id;

  return (
    <div className="folder-tree__node">
      <div
        className={`folder-tree__item ${isSelected ? 'folder-tree__item--selected' : ''}`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={() => onSelect(node)}
      >
        {hasChildren && (
          <button
            className="folder-tree__toggle"
            onClick={(e) => {
              e.stopPropagation();
              setExpanded(!expanded);
            }}
          >
            {expanded ? '▾' : '▸'}
          </button>
        )}
        {!hasChildren && <span className="folder-tree__toggle-placeholder" />}
        <span className="folder-tree__icon">📁</span>
        <span className="folder-tree__name">{node.name}</span>
      </div>
      {hasChildren && expanded && (
        <div className="folder-tree__children">
          {node.children.map((child) => (
            <FolderTreeNode
              key={child.id}
              node={child}
              selectedId={selectedId}
              onSelect={onSelect}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
