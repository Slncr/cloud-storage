import { useState } from 'react';
import Button from '../common/Button';
import './UserForm.css';

const ROLES = [
  { value: 'viewer', label: 'Просмотр и скачивание' },
  { value: 'uploader', label: 'Загрузка и скачивание' },
  { value: 'super_admin', label: 'Супер-админ' },
];

export default function UserForm({ initial, onSubmit, onCancel }) {
  const isEdit = Boolean(initial);
  const [username, setUsername] = useState(initial?.username || '');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState(initial?.full_name || '');
  const [role, setRole] = useState(initial?.role || 'viewer');
  const [isActive, setIsActive] = useState(initial?.is_active ?? true);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const data = isEdit
        ? {
            full_name: fullName,
            role,
            is_active: isActive,
            ...(password ? { password } : {}),
          }
        : { username, password, full_name: fullName, role };
      await onSubmit(data);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="user-form" onSubmit={handleSubmit}>
      {!isEdit && (
        <label className="user-form__field">
          <span>Логин</span>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            minLength={3}
            pattern="[a-zA-Z0-9_.-]+"
          />
        </label>
      )}

      <label className="user-form__field">
        <span>{isEdit ? 'Новый пароль (оставьте пустым)' : 'Пароль'}</span>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required={!isEdit}
          minLength={isEdit ? 0 : 8}
        />
      </label>

      <label className="user-form__field">
        <span>Полное имя</span>
        <input value={fullName} onChange={(e) => setFullName(e.target.value)} />
      </label>

      <label className="user-form__field">
        <span>Роль</span>
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          {ROLES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </label>

      {isEdit && (
        <label className="user-form__checkbox">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />
          Активен
        </label>
      )}

      <div className="user-form__actions">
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
