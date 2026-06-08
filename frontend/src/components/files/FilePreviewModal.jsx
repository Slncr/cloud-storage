import { useCallback, useEffect, useState } from 'react';
import Button from '../common/Button';
import LoadingSpinner from '../common/LoadingSpinner';
import Alert from '../common/Alert';
import FolderTree from '../folders/FolderTree';
import * as filesApi from '../../api/filesApi';
import * as foldersApi from '../../api/foldersApi';
import { getPreviewType, isConvertedPreview, canPreview } from '../../utils/filePreview';
import { findFolderById, findFolderPath } from '../../utils/folderTree';
import './FilePreviewModal.css';

export default function FilePreviewModal({ file: initialFile, onClose, onDownload }) {
  const [tree, setTree] = useState([]);
  const [currentFolderId, setCurrentFolderId] = useState(initialFile.folder_id);
  const [folderFiles, setFolderFiles] = useState([]);
  const [activeFile, setActiveFile] = useState(initialFile);
  const [filesLoading, setFilesLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [blobUrl, setBlobUrl] = useState(null);
  const [textContent, setTextContent] = useState('');

  const previewType = getPreviewType(activeFile);
  const converted = isConvertedPreview(activeFile);
  const breadcrumb = findFolderPath(tree, currentFolderId) || [];

  const loadFiles = useCallback(async (folderId) => {
    setFilesLoading(true);
    try {
      const data = await filesApi.fetchFolderFiles(folderId);
      setFolderFiles(data);
    } catch {
      setFolderFiles([]);
    } finally {
      setFilesLoading(false);
    }
  }, []);

  useEffect(() => {
    foldersApi.fetchFolderTree().then(setTree).catch(() => setTree([]));
    loadFiles(initialFile.folder_id);
  }, [initialFile.folder_id, loadFiles]);

  useEffect(() => {
    let url = null;
    let cancelled = false;

    async function loadPreview() {
      setLoading(true);
      setError('');
      setBlobUrl(null);
      setTextContent('');

      try {
        const blob = await filesApi.fetchFileBlob(activeFile.id);
        if (cancelled) return;

        if (previewType === 'text') {
          const text = await blob.text();
          if (!cancelled) setTextContent(text);
        } else {
          url = URL.createObjectURL(blob);
          if (!cancelled) setBlobUrl(url);
        }
      } catch (err) {
        if (!cancelled) setError(err.message || 'Не удалось загрузить документ');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPreview();

    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [activeFile.id, previewType]);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [blobUrl]);

  function handleOpenFolder(folder) {
    setCurrentFolderId(folder.id);
    loadFiles(folder.id);
  }

  function handleSelectFile(fileItem) {
    if (canPreview(fileItem)) {
      setActiveFile(fileItem);
    }
  }

  function handleFileDoubleClick(fileItem) {
    if (canPreview(fileItem)) {
      setActiveFile(fileItem);
    }
  }

  return (
    <div className="preview-overlay">
      <div className="preview-modal">
        <div className="preview-modal__header">
          <div className="preview-modal__title-wrap">
            <h2 title={activeFile.original_filename}>{activeFile.original_filename}</h2>
            {converted && !loading && !error && (
              <span className="preview-modal__badge">Конвертировано для просмотра</span>
            )}
          </div>
          <div className="preview-modal__actions">
            <Button size="sm" variant="secondary" onClick={() => onDownload(activeFile)}>
              Скачать оригинал
            </Button>
            <button className="preview-modal__close" onClick={onClose} aria-label="Закрыть">
              &times;
            </button>
          </div>
        </div>

        <div className="preview-modal__layout">
          <aside className="preview-modal__sidebar">
            <div className="preview-modal__sidebar-header">
              <span>Навигация</span>
              <span className="preview-modal__hint">Двойной клик — открыть</span>
            </div>

            {breadcrumb.length > 0 && (
              <div className="preview-modal__breadcrumb">
                {breadcrumb.map((item, i) => (
                  <span key={item.id}>
                    {i > 0 && <span className="preview-modal__breadcrumb-sep">/</span>}
                    <button
                      type="button"
                      onClick={() => handleOpenFolder(item)}
                      className={item.id === currentFolderId ? 'preview-modal__breadcrumb--active' : ''}
                    >
                      {item.name}
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="preview-modal__tree">
              <FolderTree
                tree={tree}
                selectedId={currentFolderId}
                onSelect={(folder) => setCurrentFolderId(folder.id)}
                onOpen={handleOpenFolder}
              />
            </div>

            <div className="preview-modal__files">
              <div className="preview-modal__files-header">Файлы в разделе</div>
              {filesLoading ? (
                <p className="preview-modal__files-empty">Загрузка...</p>
              ) : folderFiles.length === 0 ? (
                <p className="preview-modal__files-empty">Нет файлов</p>
              ) : (
                folderFiles.map((fileItem) => (
                  <button
                    key={fileItem.id}
                    type="button"
                    className={`preview-modal__file ${
                      activeFile.id === fileItem.id ? 'preview-modal__file--active' : ''
                    } ${!canPreview(fileItem) ? 'preview-modal__file--disabled' : ''}`}
                    onClick={() => handleSelectFile(fileItem)}
                    onDoubleClick={() => handleFileDoubleClick(fileItem)}
                    title={canPreview(fileItem) ? fileItem.name : 'Просмотр недоступен'}
                  >
                    <span className="preview-modal__file-icon" />
                    <span className="preview-modal__file-name">{fileItem.name}</span>
                  </button>
                ))
              )}
            </div>
          </aside>

          <div className="preview-modal__viewer">
            <Alert type="error" message={error} />

            {loading && (
              <div className="preview-modal__loading">
                <LoadingSpinner />
                {converted && <p>Конвертация документа...</p>}
              </div>
            )}

            {!loading && !error && previewType === 'pdf' && blobUrl && (
              <iframe className="preview-modal__iframe" src={blobUrl} title={activeFile.original_filename} />
            )}

            {!loading && !error && previewType === 'image' && blobUrl && (
              <div className="preview-modal__image-wrap">
                <img src={blobUrl} alt={activeFile.original_filename} />
              </div>
            )}

            {!loading && !error && previewType === 'text' && (
              <pre className="preview-modal__text">{textContent}</pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
