import { useCallback, useEffect, useState } from 'react';
import PageLayout from '../components/layout/PageLayout';
import FolderTree from '../components/folders/FolderTree';
import FolderIcon from '../components/folders/FolderIcon';
import FileExplorer from '../components/files/FileExplorer';
import FileUpload from '../components/files/FileUpload';
import FilePreviewModal from '../components/files/FilePreviewModal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Alert from '../components/common/Alert';
import { useAuth } from '../hooks/useAuth';
import { findFolderPath, getChildFolders } from '../utils/folderTree';
import * as foldersApi from '../api/foldersApi';
import * as filesApi from '../api/filesApi';
import './StoragePage.css';

export default function StoragePage() {
  const { canUpload, isSuperAdmin } = useAuth();
  const [tree, setTree] = useState([]);
  const [currentFolder, setCurrentFolder] = useState(null);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [contentLoading, setContentLoading] = useState(false);
  const [error, setError] = useState('');
  const [previewFile, setPreviewFile] = useState(null);
  const [favorites, setFavorites] = useState([]);

  const childFolders = getChildFolders(tree, currentFolder?.id ?? null);
  const breadcrumb = currentFolder ? findFolderPath(tree, currentFolder.id) : [];

  const loadTree = useCallback(async () => {
    try {
      const [treeData, favoritesData] = await Promise.all([
        foldersApi.fetchFolderTree(),
        foldersApi.fetchFavorites(),
      ]);
      setTree(treeData);
      setFavorites(favoritesData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFiles = useCallback(async (folderId) => {
    if (!folderId) {
      setFiles([]);
      return;
    }
    setContentLoading(true);
    try {
      const data = await filesApi.fetchFolderFiles(folderId);
      setFiles(data);
    } catch (err) {
      setError(err.message);
      setFiles([]);
    } finally {
      setContentLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTree();
  }, [loadTree]);

  useEffect(() => {
    loadFiles(currentFolder?.id ?? null);
  }, [currentFolder, loadFiles]);

  function navigateToFolder(folder) {
    setCurrentFolder(folder);
  }

  function navigateToRoot() {
    setCurrentFolder(null);
  }

  function navigateUp() {
    if (!currentFolder) return;
    if (!currentFolder.parent_id) {
      navigateToRoot();
      return;
    }
    const path = findFolderPath(tree, currentFolder.id);
    if (path && path.length > 1) {
      navigateToFolder(path[path.length - 2]);
    } else {
      navigateToRoot();
    }
  }

  async function handleUpload(file) {
    if (!currentFolder) return;
    await filesApi.uploadFile(currentFolder.id, file);
    await loadFiles(currentFolder.id);
  }

  async function handleDownload(file) {
    try {
      await filesApi.downloadFile(file.id, file.original_filename);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleFavorite(folder) {
    try {
      if (folder.is_favorite) {
        await foldersApi.removeFavorite(folder.id);
      } else {
        await foldersApi.addFavorite(folder.id);
      }
      await loadTree();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(file) {
    if (!confirm(`Удалить файл "${file.name}"?`)) return;
    try {
      await filesApi.deleteFile(file.id);
      await loadFiles(currentFolder?.id);
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <LoadingSpinner />;

  return (
    <PageLayout>
      <Alert type="error" message={error} onClose={() => setError('')} />

      <div className="storage-page">
        <aside className="storage-page__sidebar card">
          <div className="storage-page__sidebar-header">
            <h2>Разделы</h2>
          </div>
          <button type="button" className="storage-page__root-btn" onClick={navigateToRoot}>
            <FolderIcon icon="folder" size="sm" />
            Все разделы
          </button>

          {favorites.length > 0 && (
            <div className="storage-page__favorites">
              <h3>Избранное</h3>
              {favorites.map((folder) => (
                <button
                  key={folder.id}
                  type="button"
                  className={`storage-page__favorite ${currentFolder?.id === folder.id ? 'storage-page__favorite--active' : ''}`}
                  onClick={() => navigateToFolder(folder)}
                  onDoubleClick={() => navigateToFolder(folder)}
                >
                  <FolderIcon icon={folder.icon || 'folder'} size="sm" />
                  <span>{folder.name}</span>
                </button>
              ))}
            </div>
          )}

          <FolderTree
            tree={tree}
            selectedId={currentFolder?.id}
            onSelect={navigateToFolder}
            onOpen={navigateToFolder}
            onToggleFavorite={handleToggleFavorite}
          />
        </aside>

        <section className="storage-page__content card">
          <div className="storage-page__toolbar">
            <div className="storage-page__nav-buttons">
              <button
                type="button"
                className="storage-page__nav-btn"
                onClick={navigateUp}
                disabled={!currentFolder}
                title="Вверх"
              >
                ↑
              </button>
              <button type="button" className="storage-page__nav-btn" onClick={navigateToRoot} title="Корень">
                ⌂
              </button>
            </div>

            <nav className="storage-page__breadcrumb">
              <button type="button" onClick={navigateToRoot}>Все разделы</button>
              {breadcrumb.map((item) => (
                <span key={item.id}>
                  <span className="storage-page__breadcrumb-sep">›</span>
                  <button type="button" onClick={() => navigateToFolder(item)}>
                    {item.name}
                  </button>
                </span>
              ))}
            </nav>
          </div>

          {currentFolder?.description && (
            <p className="storage-page__description">{currentFolder.description}</p>
          )}

          {canUpload && currentFolder && <FileUpload onUpload={handleUpload} />}

          <FileExplorer
            folders={childFolders}
            files={currentFolder ? files : []}
            loading={contentLoading}
            onOpenFolder={navigateToFolder}
            onPreviewFile={setPreviewFile}
            onDownloadFile={handleDownload}
            onDeleteFile={handleDelete}
            canDelete={isSuperAdmin}
          />
        </section>
      </div>

      {previewFile && (
        <FilePreviewModal
          file={previewFile}
          onClose={() => setPreviewFile(null)}
          onDownload={handleDownload}
        />
      )}
    </PageLayout>
  );
}
