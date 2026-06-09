import { useState } from 'react';
import Button from '../common/Button';
import FolderTreeSelect from './FolderTreeSelect';
import IconPicker from './IconPicker';
import './FolderForm.css';

export default function FolderForm({ initial, tree, onSubmit, onCancel, onDelete }) {
  const [name, setName] = useState(initial?.name || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [parentId, setParentId] = useState(initial?.parent_id ?? null);
  const [icon, setIcon] = useState(initial?.icon || 'folder');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit({
        name,
        description: description || null,
        parent_id: parentId,
        icon,
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="folder-form" onSubmit={handleSubmit}>
      <label className="folder-form__field">
        <span>Название</span>
        <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={255} />
      </label>

      <label className="folder-form__field">
        <span>Описание</span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          maxLength={2000}
        />
      </label>

      <div className="folder-form__field">
        <span>Иконка раздела</span>
        <IconPicker value={icon} onChange={setIcon} />
      </div>

      <div className="folder-form__field">
        <span>Родительский раздел</span>
        <FolderTreeSelect
          tree={tree}
          value={parentId}
          excludeId={initial?.id}
          onChange={setParentId}
        />
      </div>

      <div className="folder-form__actions">
        {onDelete && (
          <Button type="button" variant="danger" onClick={onDelete} className="folder-form__delete">
            Удалить раздел
          </Button>
        )}
        <div className="folder-form__actions-right">
          <Button type="button" variant="secondary" onClick={onCancel}>
            Отмена
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? 'Сохранение...' : 'Сохранить'}
          </Button>
        </div>
      </div>
    </form>
  );
}
