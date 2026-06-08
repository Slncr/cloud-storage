import FileListItem from './FileListItem';
import './FileList.css';

export default function FileList({ files, onPreview, onDownload, onDelete, canDelete }) {
  if (!files || files.length === 0) {
    return <p className="file-list__empty">В этом разделе нет файлов</p>;
  }

  return (
    <div className="file-list">
      <div className="file-list__header">
        <span>Имя</span>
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
