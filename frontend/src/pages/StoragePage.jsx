import { useCallback, useEffect, useState } from 'react';
import PageLayout from '../components/layout/PageLayout';
import FolderTree from '../components/folders/FolderTree';
import FileList from '../components/files/FileList';
import FileUpload from '../components/files/FileUpload';
import FilePreviewModal from '../components/files/FilePreviewModal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Alert from '../components/common/Alert';
import { useAuth } from '../hooks/useAuth';
import * as foldersApi from '../api/foldersApi';
import * as filesApi from '../api/filesApi';
import './StoragePage.css';

export default function StoragePage() {
  const { canUpload, isSuperAdmin } = useAuth();
  const [tree, setTree] = useState([]);
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filesLoading, setFilesLoading] = useState(false);
  const [error, setError] = useState('');
  const [previewFile, setPreviewFile] = useState(null);

  const loadTree = useCallback(async () => {
    try {
      const data = await foldersApi.fetchFolderTree();
      setTree(data);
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
    setFilesLoading(true);
    try {
      const data = await filesApi.fetchFolderFiles(folderId);
      setFiles(data);
    } catch (err) {
      setError(err.message);
      setFiles([]);
    } finally {
      setFilesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTree();
  }, [loadTree]);

  function handleSelectFolder(folder) {
    setSelectedFolder(folder);
    loadFiles(folder.id);
  }

  async function handleUpload(file) {
    if (!selectedFolder) return;
    await filesApi.uploadFile(selectedFolder.id, file);
    await loadFiles(selectedFolder.id);
  }

  async function handleDownload(file) {
    try {
      await filesApi.downloadFile(file.id, file.original_filename);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(file) {
    if (!confirm(`Удалить файл "${file.name}"?`)) return;
    try {
      await filesApi.deleteFile(file.id);
      await loadFiles(selectedFolder.id);
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <LoadingSpinner />;

  return (
    <PageLayout>
      <Alert type="error" message={error} onClose={() => setError('')} />

      <div className="storage-page">
        <aside className="storage-page__sidebar">
          <h2>Разделы</h2>
          <FolderTree
            tree={tree}
            selectedId={selectedFolder?.id}
            onSelect={handleSelectFolder}
          />
        </aside>

        <section className="storage-page__content">
          {selectedFolder ? (
            <>
              <div className="storage-page__header">
                <h2>{selectedFolder.name}</h2>
                {selectedFolder.description && (
                  <p className="storage-page__description">{selectedFolder.description}</p>
                )}
              </div>

              {canUpload && <FileUpload onUpload={handleUpload} />}

              {filesLoading ? (
                <LoadingSpinner />
              ) : (
                <FileList
                  files={files}
                  onPreview={setPreviewFile}
                  onDownload={handleDownload}
                  onDelete={handleDelete}
                  canDelete={isSuperAdmin}
                />
              )}
            </>
          ) : (
            <div className="storage-page__placeholder">
              <p>Выберите раздел в дереве слева</p>
            </div>
          )}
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
