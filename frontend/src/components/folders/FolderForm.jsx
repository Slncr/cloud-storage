import { useState } from 'react';
import Button from '../common/Button';
import './FolderForm.css';

export default function FolderForm({ initial, folders, onSubmit, onCancel }) {
  const [name, setName] = useState(initial?.name || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [parentId, setParentId] = useState(initial?.parent_id ?? '');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit({
        name,
        description: description || null,
        parent_id: parentId ? Number(parentId) : null,
      });
    } finally {
      setLoading(false);
    }
  }

  const excludeId = initial?.id;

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

      <label className="folder-form__field">
        <span>Родительский раздел</span>
        <select value={parentId} onChange={(e) => setParentId(e.target.value)}>
          <option value="">— Корневой уровень —</option>
          {folders
            .filter((f) => f.id !== excludeId)
            .map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
        </select>
      </label>

      <div className="folder-form__actions">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Отмена
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? 'Сохранение...' : 'Сохранить'}
        </Button>
      </div>
    </form>
  );
}
