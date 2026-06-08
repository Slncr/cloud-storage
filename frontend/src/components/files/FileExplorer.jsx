import { formatFileSize, formatDate } from '../../utils/format';
import { canPreview } from '../../utils/filePreview';
import FolderIcon from '../folders/FolderIcon';
import './FileExplorer.css';

export default function FileExplorer({
  folders,
  files,
  loading,
  onOpenFolder,
  onPreviewFile,
  onDownloadFile,
  onDeleteFile,
  canDelete,
}) {
  const isEmpty = !loading && folders.length === 0 && files.length === 0;

  return (
    <div className="file-explorer">
      <div className="file-explorer__header">
        <span>Имя</span>
        <span>Тип</span>
        <span>Размер</span>
        <span>Изменён</span>
        <span />
      </div>

      {loading && <div className="file-explorer__loading">Загрузка...</div>}

      {!loading && folders.map((folder) => (
        <div
          key={`folder-${folder.id}`}
          className="file-explorer__row file-explorer__row--folder"
          onDoubleClick={() => onOpenFolder(folder)}
        >
          <div className="file-explorer__name">
            <FolderIcon icon={folder.icon || 'folder'} size="md" />
            <span title={folder.name}>{folder.name}</span>
          </div>
          <span className="file-explorer__type">Папка</span>
          <span className="file-explorer__meta">—</span>
          <span className="file-explorer__meta">—</span>
          <span className="file-explorer__actions">
            <button type="button" className="file-explorer__action" onClick={() => onOpenFolder(folder)}>
              Открыть
            </button>
          </span>
        </div>
      ))}

      {!loading && files.map((file) => {
        const previewable = canPreview(file);
        return (
          <div
            key={`file-${file.id}`}
            className={`file-explorer__row ${previewable ? 'file-explorer__row--file' : ''}`}
            onDoubleClick={previewable ? () => onPreviewFile(file) : undefined}
          >
            <div className="file-explorer__name">
              <span className="file-explorer__icon file-explorer__icon--file" />
              <span title={file.original_filename}>{file.name}</span>
            </div>
            <span className="file-explorer__type">Файл</span>
            <span className="file-explorer__meta">{formatFileSize(file.size)}</span>
            <span className="file-explorer__meta">{formatDate(file.created_at)}</span>
            <span className="file-explorer__actions">
              {previewable && (
                <button type="button" className="file-explorer__action" onClick={() => onPreviewFile(file)}>
                  Просмотр
                </button>
              )}
              <button type="button" className="file-explorer__action" onClick={() => onDownloadFile(file)}>
                Скачать
              </button>
              {canDelete && (
                <button
                  type="button"
                  className="file-explorer__action file-explorer__action--danger"
                  onClick={() => onDeleteFile(file)}
                >
                  Удалить
                </button>
              )}
            </span>
          </div>
        );
      })}

      {isEmpty && (
        <div className="file-explorer__empty">
          <span className="file-explorer__empty-icon" />
          <p>Папка пуста</p>
          <span>Здесь пока нет вложенных разделов и файлов</span>
        </div>
      )}
    </div>
  );
}
