import { useCallback, useEffect, useState } from 'react';
import PageLayout from '../components/layout/PageLayout';
import AdminTabs from '../components/admin/AdminTabs';
import UserTable from '../components/admin/UserTable';
import UserForm from '../components/admin/UserForm';
import FolderForm from '../components/folders/FolderForm';
import FolderTree from '../components/folders/FolderTree';
import PermissionManager from '../components/admin/PermissionManager';
import ActivityLogTable from '../components/admin/ActivityLogTable';
import OnlineUsersPanel from '../components/admin/OnlineUsersPanel';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import Alert from '../components/common/Alert';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { flattenTree } from '../utils/folderTree';
import * as usersApi from '../api/usersApi';
import * as foldersApi from '../api/foldersApi';
import * as filesApi from '../api/filesApi';
import * as auditApi from '../api/auditApi';
import './AdminPage.css';

export default function AdminPage() {
  const [tab, setTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [tree, setTree] = useState([]);
  const [flatFolders, setFlatFolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [userModal, setUserModal] = useState(null);
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [folderModal, setFolderModal] = useState(null);
  const [permTarget, setPermTarget] = useState({ type: 'folder', id: null, name: '' });
  const [permFolderFiles, setPermFolderFiles] = useState([]);
  const [permFolderId, setPermFolderId] = useState(null);
  const [activityLogs, setActivityLogs] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [actionFilter, setActionFilter] = useState('');
  const [auditLoading, setAuditLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [usersData, treeData] = await Promise.all([
        usersApi.fetchUsers(),
        foldersApi.fetchFolderTree(),
      ]);
      setUsers(usersData);
      setTree(treeData);
      setFlatFolders(flattenTree(treeData));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const loadAuditData = useCallback(async (filter = actionFilter) => {
    setAuditLoading(true);
    try {
      const [logs, online] = await Promise.all([
        auditApi.fetchActivityLogs({ limit: 200, action: filter || undefined }),
        auditApi.fetchOnlineUsers(),
      ]);
      setActivityLogs(logs);
      setOnlineUsers(online);
    } catch (err) {
      setError(err.message);
    } finally {
      setAuditLoading(false);
    }
  }, [actionFilter]);

  useEffect(() => {
    if (tab !== 'audit') return undefined;

    loadAuditData();
    const intervalId = setInterval(() => {
      auditApi.fetchOnlineUsers().then(setOnlineUsers).catch(() => {});
    }, 30_000);
    return () => clearInterval(intervalId);
  }, [tab, loadAuditData]);

  function handleActionFilterChange(filter) {
    setActionFilter(filter);
    loadAuditData(filter);
  }

  async function handleCreateUser(data) {
    await usersApi.createUser(data);
    setUserModal(null);
    await loadData();
  }

  async function handleUpdateUser(data) {
    await usersApi.updateUser(userModal.id, data);
    setUserModal(null);
    await loadData();
  }

  async function handleDeleteUser(user) {
    if (!confirm(`Удалить пользователя "${user.username}"?`)) return;
    try {
      await usersApi.deleteUser(user.id);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateFolder(data) {
    await foldersApi.createFolder(data);
    setFolderModal(null);
    await loadData();
  }

  async function handleUpdateFolder(data) {
    const folderId = folderModal.id;
    await foldersApi.updateFolder(folderId, data);
    setFolderModal(null);
    await loadData();
    setSelectedFolder((current) => (current?.id === folderId ? { ...current, ...data, id: folderId } : current));
  }

  async function handleDeleteFolder(folder) {
    if (!confirm(`Удалить раздел "${folder.name}" и всё содержимое?`)) return;
    try {
      await foldersApi.deleteFolder(folder.id);
      setFolderModal(null);
      setSelectedFolder(null);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  function openFolderEditor() {
    if (!selectedFolder) return;
    setFolderModal({ mode: 'edit', ...selectedFolder });
  }

  async function handleSelectPermFolder(folder) {
    setPermFolderId(folder.id);
    setPermTarget({ type: 'folder', id: folder.id, name: folder.name });
    try {
      const files = await filesApi.fetchFolderFiles(folder.id);
      setPermFolderFiles(files);
    } catch {
      setPermFolderFiles([]);
    }
  }

  if (loading) return <LoadingSpinner />;

  return (
    <PageLayout>
      <div className="admin-page__intro">
        <h1>Администрирование</h1>
        <p>Управление пользователями, структурой разделов, ограничениями доступа и журналом активности</p>
      </div>
      <Alert type="error" message={error} onClose={() => setError('')} />

      <AdminTabs active={tab} onChange={setTab} />

      {tab === 'users' && (
        <div className="admin-page__section card">
          <div className="admin-page__toolbar">
            <Button onClick={() => setUserModal({ mode: 'create' })}>+ Новый пользователь</Button>
          </div>
          <UserTable
            users={users}
            onEdit={(user) => setUserModal({ mode: 'edit', ...user })}
            onDelete={handleDeleteUser}
          />
        </div>
      )}

      {tab === 'folders' && (
        <div className="admin-page__section card">
          <div className="admin-page__toolbar">
            <Button onClick={() => setFolderModal({ mode: 'create' })}>+ Новый раздел</Button>
          </div>
          <div className="admin-page__folders">
            <FolderTree
              tree={tree}
              selectedId={selectedFolder?.id}
              onSelect={setSelectedFolder}
              onOpen={openFolderEditor}
            />
            {selectedFolder && (
              <div className="admin-page__folder-actions">
                <p className="admin-page__folder-selected">{selectedFolder.name}</p>
                <Button variant="secondary" size="sm" onClick={openFolderEditor}>
                  Редактировать
                </Button>
                <Button variant="danger" size="sm" onClick={() => handleDeleteFolder(selectedFolder)}>
                  Удалить
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="admin-page__section card">
          <OnlineUsersPanel users={onlineUsers} loading={auditLoading} />
          <ActivityLogTable
            logs={activityLogs}
            actionFilter={actionFilter}
            onFilterChange={handleActionFilterChange}
            loading={auditLoading}
          />
        </div>
      )}

      {tab === 'permissions' && (
        <div className="admin-page__section admin-page__permissions card">
          <div className="admin-page__perm-sidebar">
            <h3>Разделы</h3>
            <p className="admin-page__perm-hint">Выберите раздел или файл для настройки ограничений</p>
            <FolderTree
              tree={tree}
              selectedId={permFolderId}
              onSelect={handleSelectPermFolder}
              onOpen={handleSelectPermFolder}
            />
            {permFolderFiles.length > 0 && (
              <div className="admin-page__perm-files">
                <h3>Файлы</h3>
                {permFolderFiles.map((file) => (
                  <button
                    key={file.id}
                    type="button"
                    className={`admin-page__perm-file ${
                      permTarget.type === 'file' && permTarget.id === file.id ? 'admin-page__perm-file--active' : ''
                    }`}
                    onClick={() => setPermTarget({ type: 'file', id: file.id, name: file.name })}
                  >
                    {file.name}
                  </button>
                ))}
              </div>
            )}
          </div>
          <PermissionManager
            users={users}
            targetType={permTarget.type}
            targetId={permTarget.id}
            targetName={permTarget.name}
          />
        </div>
      )}

      {userModal && (
        <Modal
          title={userModal.mode === 'create' ? 'Новый пользователь' : 'Редактирование'}
          onClose={() => setUserModal(null)}
        >
          <UserForm
            initial={userModal.mode === 'edit' ? userModal : null}
            onSubmit={userModal.mode === 'create' ? handleCreateUser : handleUpdateUser}
            onCancel={() => setUserModal(null)}
          />
        </Modal>
      )}

      {folderModal && (
        <Modal
          title={folderModal.mode === 'create' ? 'Новый раздел' : 'Редактирование раздела'}
          onClose={() => setFolderModal(null)}
        >
          <FolderForm
            initial={folderModal.mode === 'edit' ? folderModal : null}
            tree={tree}
            onSubmit={folderModal.mode === 'create' ? handleCreateFolder : handleUpdateFolder}
            onCancel={() => setFolderModal(null)}
            onDelete={
              folderModal.mode === 'edit'
                ? () => handleDeleteFolder(folderModal)
                : undefined
            }
          />
        </Modal>
      )}
    </PageLayout>
  );
}
