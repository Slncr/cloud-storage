import Button from '../common/Button';
import { formatFileSize, formatDate } from '../../utils/format';
import { canPreview } from '../../utils/filePreview';
import './FileList.css';

export default function FileListItem({ file, onPreview, onDownload, onDelete, canDelete }) {
  const previewable = canPreview(file);

  return (
    <div className="file-list__row">
      <span
        className={`file-list__name ${previewable ? 'file-list__name--clickable' : ''}`}
        title={file.original_filename}
        onClick={previewable ? () => onPreview(file) : undefined}
      >
        📄 {file.name}
      </span>
      <span className="file-list__size">{formatFileSize(file.size)}</span>
      <span className="file-list__date">{formatDate(file.created_at)}</span>
      <span className="file-list__actions">
        {previewable && (
          <Button size="sm" variant="primary" onClick={() => onPreview(file)}>
            Просмотр
          </Button>
        )}
        <Button size="sm" variant="secondary" onClick={() => onDownload(file)}>
          Скачать
        </Button>
        {canDelete && (
          <Button size="sm" variant="danger" onClick={() => onDelete(file)}>
            Удалить
          </Button>
        )}
      </span>
    </div>
  );
}
