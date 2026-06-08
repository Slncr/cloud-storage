import { useCallback, useEffect, useState } from 'react';
import PageLayout from '../components/layout/PageLayout';
import AdminTabs from '../components/admin/AdminTabs';
import UserTable from '../components/admin/UserTable';
import UserForm from '../components/admin/UserForm';
import FolderForm from '../components/folders/FolderForm';
import FolderTree from '../components/folders/FolderTree';
import PermissionManager from '../components/admin/PermissionManager';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import Alert from '../components/common/Alert';
import LoadingSpinner from '../components/common/LoadingSpinner';
import * as usersApi from '../api/usersApi';
import * as foldersApi from '../api/foldersApi';
import * as filesApi from '../api/filesApi';
import './AdminPage.css';

function flattenTree(nodes, result = []) {
  for (const node of nodes) {
    result.push({ id: node.id, name: node.name, parent_id: node.parent_id });
    if (node.children?.length) flattenTree(node.children, result);
  }
  return result;
}

export default function AdminPage() {
  const [tab, setTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [tree, setTree] = useState([]);
  const [flatFolders, setFlatFolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [userModal, setUserModal] = useState(null);
  const [folderModal, setFolderModal] = useState(null);
  const [permTarget, setPermTarget] = useState({ type: 'folder', id: null });
  const [permFolderFiles, setPermFolderFiles] = useState([]);
  const [permFolderId, setPermFolderId] = useState(null);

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
    await foldersApi.updateFolder(folderModal.id, data);
    setFolderModal(null);
    await loadData();
  }

  async function handleDeleteFolder(folder) {
    if (!confirm(`Удалить раздел "${folder.name}" и всё содержимое?`)) return;
    try {
      await foldersApi.deleteFolder(folder.id);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <LoadingSpinner />;

  return (
    <PageLayout>
      <h1 className="admin-page__title">Администрирование</h1>
      <Alert type="error" message={error} onClose={() => setError('')} />

      <AdminTabs active={tab} onChange={setTab} />

      {tab === 'users' && (
        <div className="admin-page__section">
          <div className="admin-page__toolbar">
            <Button onClick={() => setUserModal({ mode: 'create' })}>
              + Новый пользователь
            </Button>
          </div>
          <UserTable
            users={users}
            onEdit={(user) => setUserModal({ mode: 'edit', ...user })}
            onDelete={handleDeleteUser}
          />
        </div>
      )}

      {tab === 'folders' && (
        <div className="admin-page__section">
          <div className="admin-page__toolbar">
            <Button onClick={() => setFolderModal({ mode: 'create' })}>
              + Новый раздел
            </Button>
          </div>
          <div className="admin-page__folders">
            <FolderTree
              tree={tree}
              selectedId={folderModal?.id}
              onSelect={(folder) => setFolderModal({ mode: 'edit', ...folder })}
            />
            {folderModal?.mode === 'edit' && (
              <div className="admin-page__folder-actions">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setFolderModal({ mode: 'edit', ...folderModal })}
                >
                  Редактировать
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => handleDeleteFolder(folderModal)}
                >
                  Удалить
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'permissions' && (
        <div className="admin-page__section admin-page__permissions">
          <div className="admin-page__perm-sidebar">
            <h3>Разделы</h3>
            <FolderTree
              tree={tree}
              selectedId={permFolderId}
              onSelect={async (folder) => {
                setPermFolderId(folder.id);
                setPermTarget({ type: 'folder', id: folder.id });
                try {
                  const files = await filesApi.fetchFolderFiles(folder.id);
                  setPermFolderFiles(files);
                } catch {
                  setPermFolderFiles([]);
                }
              }}
            />
            {permFolderFiles.length > 0 && (
              <div className="admin-page__perm-files">
                <h3>Файлы раздела</h3>
                {permFolderFiles.map((file) => (
                  <button
                    key={file.id}
                    className={`admin-page__perm-file ${
                      permTarget.type === 'file' && permTarget.id === file.id
                        ? 'admin-page__perm-file--active'
                        : ''
                    }`}
                    onClick={() => setPermTarget({ type: 'file', id: file.id })}
                  >
                    {file.name}
                  </button>
                ))}
              </div>
            )}
          </div>
          <PermissionManager
            users={users}
            folders={flatFolders}
            targetType={permTarget.type}
            targetId={permTarget.id}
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
            folders={flatFolders}
            onSubmit={folderModal.mode === 'create' ? handleCreateFolder : handleUpdateFolder}
            onCancel={() => setFolderModal(null)}
          />
        </Modal>
      )}
    </PageLayout>
  );
}
