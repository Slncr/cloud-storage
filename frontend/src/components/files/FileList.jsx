import FileListItem from './FileListItem';
import './FileList.css';

export default function FileList({ files, onPreview, onDownload, onDelete, canDelete }) {
  if (!files || files.length === 0) {
    return (
      <div className="file-list__empty">
        <p>В этом разделе пока нет документов</p>
      </div>
    );
  }

  return (
    <div className="file-list">
      <div className="file-list__header">
        <span>Документ</span>
        <span>Размер</span>
        <span>Дата</span>
        <span>Действия</span>
      </div>
      {files.map((file) => (
        <FileListItem
          key={file.id}
          file={file}
          onPreview={onPreview}
          onDownload={onDownload}
          onDelete={onDelete}
          canDelete={canDelete}
        />
      ))}
    </div>
  );
}
