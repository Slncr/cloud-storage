import { useState } from 'react';
import FolderIcon from './FolderIcon';
import './FolderTreeSelect.css';

function TreeSelectNode({ node, depth, selectedId, excludeId, onSelect }) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.children?.length > 0;
  const isExcluded = node.id === excludeId;
  const isSelected = selectedId === node.id;

  if (isExcluded) return null;

  return (
    <div className="tree-select__branch">
      <button
        type="button"
        className={`tree-select__item ${isSelected ? 'tree-select__item--selected' : ''}`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={() => onSelect(node.id)}
      >
        {hasChildren ? (
          <span
            className={`tree-select__chevron ${expanded ? 'tree-select__chevron--open' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              setExpanded(!expanded);
            }}
          />
        ) : (
          <span className="tree-select__chevron-placeholder" />
        )}
        <FolderIcon icon={node.icon} size="sm" />
        <span className="tree-select__name">{node.name}</span>
      </button>
      {hasChildren && expanded && (
        <div className="tree-select__children">
          {node.children.map((child) => (
            <TreeSelectNode
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedId={selectedId}
              excludeId={excludeId}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function FolderTreeSelect({ tree, value, excludeId, onChange }) {
  const selectedId = value ? Number(value) : null;

  return (
    <div className="tree-select">
      <button
        type="button"
        className={`tree-select__root ${selectedId === null ? 'tree-select__item--selected' : ''}`}
        onClick={() => onChange(null)}
      >
        <FolderIcon icon="folder" size="sm" />
        <span>— Корневой уровень —</span>
      </button>
      {tree.map((node) => (
        <TreeSelectNode
          key={node.id}
          node={node}
          depth={0}
          selectedId={selectedId}
          excludeId={excludeId}
          onSelect={onChange}
        />
      ))}
    </div>
  );
}
