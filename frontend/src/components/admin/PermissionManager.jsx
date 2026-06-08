import { useEffect, useState } from 'react';
import Button from '../common/Button';
import Alert from '../common/Alert';
import * as permissionsApi from '../../api/permissionsApi';
import './PermissionManager.css';

export default function PermissionManager({ users, folders, files, targetType, targetId }) {
  const [permissions, setPermissions] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [canRead, setCanRead] = useState(true);
  const [canWrite, setCanWrite] = useState(false);
  const [canDownload, setCanDownload] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isFolder = targetType === 'folder';

  useEffect(() => {
    loadPermissions();
  }, [targetType, targetId]);

  async function loadPermissions() {
    if (!targetId) return;
    try {
      const data = isFolder
        ? await permissionsApi.fetchFolderPermissions(targetId)
        : await permissionsApi.fetchFilePermissions(targetId);
      setPermissions(data);
    } catch {
      setPermissions([]);
    }
  }

  async function handleAdd(e) {
    e.preventDefault();
    if (!selectedUserId) return;
    setError('');
    setLoading(true);
    try {
      if (isFolder) {
        await permissionsApi.createFolderPermission({
          user_id: Number(selectedUserId),
          folder_id: targetId,
          can_read: canRead,
          can_write: canWrite,
          can_download: canDownload,
        });
      } else {
        await permissionsApi.createFilePermission({
          user_id: Number(selectedUserId),
          file_id: targetId,
          can_read: canRead,
          can_download: canDownload,
        });
      }
      setSelectedUserId('');
      await loadPermissions();
    } catch (err) {
      setError(err.message || 'Ошибка');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(permId) {
    if (!confirm('Удалить доступ?')) return;
    if (isFolder) {
      await permissionsApi.deleteFolderPermission(permId);
    } else {
      await permissionsApi.deleteFilePermission(permId);
    }
    await loadPermissions();
  }

  function getUserName(userId) {
    const user = users.find((u) => u.id === userId);
    return user ? `${user.full_name || user.username}` : `#${userId}`;
  }

  if (!targetId) {
    return <p className="permission-manager__hint">Выберите раздел или файл</p>;
  }

  return (
    <div className="permission-manager">
      <h3>Доступ: {isFolder ? 'раздел' : 'файл'} #{targetId}</h3>

      <Alert type="error" message={error} onClose={() => setError('')} />

      <form className="permission-manager__form" onSubmit={handleAdd}>
        <select value={selectedUserId} onChange={(e) => setSelectedUserId(e.target.value)} required>
          <option value="">— Пользователь —</option>
          {users
            .filter((u) => u.role !== 'super_admin')
            .map((u) => (
              <option key={u.id} value={u.id}>
                {u.full_name || u.username} ({u.role})
              </option>
            ))}
        </select>

        <label>
          <input type="checkbox" checked={canRead} onChange={(e) => setCanRead(e.target.checked)} />
          Просмотр
        </label>
        {isFolder && (
          <label>
            <input type="checkbox" checked={canWrite} onChange={(e) => setCanWrite(e.target.checked)} />
            Загрузка
          </label>
        )}
        <label>
          <input type="checkbox" checked={canDownload} onChange={(e) => setCanDownload(e.target.checked)} />
          Скачивание
        </label>

        <Button type="submit" size="sm" disabled={loading}>
          Добавить
        </Button>
      </form>

      <div className="permission-manager__list">
        {permissions.length === 0 && (
          <p className="permission-manager__hint">Нет настроенных прав доступа</p>
        )}
        {permissions.map((perm) => (
          <div key={perm.id} className="permission-manager__item">
            <span>{getUserName(perm.user_id)}</span>
            <span className="permission-manager__flags">
              {perm.can_read && '👁 '}
              {perm.can_write && '⬆ '}
              {perm.can_download && '⬇'}
            </span>
            <Button size="sm" variant="danger" onClick={() => handleDelete(perm.id)}>
              ✕
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
