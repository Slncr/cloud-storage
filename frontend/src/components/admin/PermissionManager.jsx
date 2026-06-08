import { useEffect, useState } from 'react';
import Button from '../common/Button';
import Alert from '../common/Alert';
import * as permissionsApi from '../../api/permissionsApi';
import './PermissionManager.css';

const ROLE_LABELS = {
  viewer: 'Просмотр',
  uploader: 'Загрузка',
};

export default function PermissionManager({ users, targetType, targetId, targetName }) {
  const [restricted, setRestricted] = useState(false);
  const [allowedUsers, setAllowedUsers] = useState({});
  const [allowRead, setAllowRead] = useState(true);
  const [allowWrite, setAllowWrite] = useState(false);
  const [allowDownload, setAllowDownload] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);

  const isFolder = targetType === 'folder';
  const regularUsers = users.filter((u) => u.role !== 'super_admin');

  useEffect(() => {
    loadAllowlist();
  }, [targetType, targetId]);

  async function loadAllowlist() {
    if (!targetId) return;
    setInitialLoading(true);
    setError('');
    try {
      const data = isFolder
        ? await permissionsApi.fetchFolderPermissions(targetId)
        : await permissionsApi.fetchFilePermissions(targetId);

      if (data.length === 0) {
        setRestricted(false);
        setAllowedUsers({});
        setAllowRead(true);
        setAllowWrite(false);
        setAllowDownload(true);
      } else {
        const allowed = {};
        data.forEach((perm) => {
          allowed[perm.user_id] = true;
        });
        const first = data[0];
        setRestricted(true);
        setAllowedUsers(allowed);
        setAllowRead(first.can_read);
        setAllowWrite(isFolder ? first.can_write : false);
        setAllowDownload(first.can_download);
      }
    } catch {
      setRestricted(false);
      setAllowedUsers({});
    } finally {
      setInitialLoading(false);
    }
  }

  function toggleUser(userId) {
    setAllowedUsers((prev) => {
      const next = { ...prev };
      if (next[userId]) delete next[userId];
      else next[userId] = true;
      return next;
    });
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const selectedIds = Object.keys(allowedUsers).map(Number);

      if (restricted && selectedIds.length === 0) {
        setError('Выберите хотя бы одного пользователя');
        setLoading(false);
        return;
      }

      const usersPayload = selectedIds.map((userId) => ({
        user_id: userId,
        can_read: allowRead,
        can_write: isFolder ? allowWrite : false,
        can_download: allowDownload,
      }));

      if (isFolder) {
        await permissionsApi.syncFolderAllowlist(targetId, {
          enabled: restricted,
          users: usersPayload,
        });
      } else {
        await permissionsApi.syncFileAllowlist(targetId, {
          enabled: restricted,
          users: usersPayload,
        });
      }

      setSuccess(restricted ? 'Ограничение сохранено' : 'Доступ открыт для всех');
      await loadAllowlist();
    } catch (err) {
      setError(err.message || 'Ошибка сохранения');
    } finally {
      setLoading(false);
    }
  }

  if (!targetId) {
    return (
      <div className="restriction-manager restriction-manager--empty">
        <div className="restriction-manager__empty-icon" />
        <p>Выберите раздел или файл слева</p>
        <span>По умолчанию все пользователи видят всё содержимое</span>
      </div>
    );
  }

  if (initialLoading) {
    return <p className="restriction-manager__loading">Загрузка...</p>;
  }

  const allowedCount = Object.keys(allowedUsers).length;

  return (
    <div className="restriction-manager">
      <div className="restriction-manager__header">
        <h3>{isFolder ? 'Раздел' : 'Файл'}: {targetName || `#${targetId}`}</h3>
        <p className="restriction-manager__desc">
          По умолчанию доступ открыт для всех. Включите ограничение, чтобы разрешить только выбранным пользователям.
        </p>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={success} onClose={() => setSuccess('')} />

      <form className="restriction-manager__form" onSubmit={handleSave}>
        <label className="restriction-manager__toggle">
          <input
            type="checkbox"
            checked={restricted}
            onChange={(e) => setRestricted(e.target.checked)}
          />
          <span>Запретить всем, кроме выбранных</span>
        </label>

        {restricted && (
          <>
            <div className="restriction-manager__capabilities">
              <span className="restriction-manager__capabilities-label">Разрешить выбранным:</span>
              <label className="restriction-manager__checkbox">
                <input type="checkbox" checked={allowRead} onChange={(e) => setAllowRead(e.target.checked)} />
                Просмотр
              </label>
              {isFolder && (
                <label className="restriction-manager__checkbox">
                  <input type="checkbox" checked={allowWrite} onChange={(e) => setAllowWrite(e.target.checked)} />
                  Загрузка
                </label>
              )}
              <label className="restriction-manager__checkbox">
                <input type="checkbox" checked={allowDownload} onChange={(e) => setAllowDownload(e.target.checked)} />
                Скачивание
              </label>
            </div>

            <div className="restriction-manager__users">
              <span className="restriction-manager__users-label">
                Кому разрешить доступ ({allowedCount})
              </span>
              {regularUsers.length === 0 ? (
                <p className="restriction-manager__hint">Нет пользователей для выбора</p>
              ) : (
                regularUsers.map((user) => (
                  <label key={user.id} className="restriction-manager__user-row">
                    <input
                      type="checkbox"
                      checked={Boolean(allowedUsers[user.id])}
                      onChange={() => toggleUser(user.id)}
                    />
                    <span className="restriction-manager__user-name">
                      {user.full_name || user.username}
                    </span>
                    <span className="restriction-manager__user-role">
                      {ROLE_LABELS[user.role] || user.role}
                    </span>
                  </label>
                ))
              )}
            </div>
          </>
        )}

        {!restricted && (
          <div className="restriction-manager__open-access">
            <span className="restriction-manager__open-icon">✓</span>
            <div>
              <strong>Доступ открыт для всех</strong>
              <p>Любой авторизованный пользователь видит этот {isFolder ? 'раздел' : 'файл'}</p>
            </div>
          </div>
        )}

        <Button type="submit" disabled={loading}>
          {loading ? 'Сохранение...' : 'Сохранить'}
        </Button>
      </form>
    </div>
  );
}
