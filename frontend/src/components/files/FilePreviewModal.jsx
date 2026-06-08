import { useEffect, useState } from 'react';
import Button from '../common/Button';
import LoadingSpinner from '../common/LoadingSpinner';
import Alert from '../common/Alert';
import * as filesApi from '../../api/filesApi';
import { getPreviewType, isConvertedPreview } from '../../utils/filePreview';
import './FilePreviewModal.css';

export default function FilePreviewModal({ file, onClose, onDownload }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [blobUrl, setBlobUrl] = useState(null);
  const [textContent, setTextContent] = useState('');

  const previewType = getPreviewType(file);
  const converted = isConvertedPreview(file);

  useEffect(() => {
    let url = null;
    let cancelled = false;

    async function loadPreview() {
      setLoading(true);
      setError('');
      setBlobUrl(null);
      setTextContent('');
      try {
        const blob = await filesApi.fetchFileBlob(file.id);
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
  }, [file.id, previewType]);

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

  return (
    <div className="preview-overlay" onClick={onClose}>
      <div className="preview-modal" onClick={(e) => e.stopPropagation()}>
        <div className="preview-modal__header">
          <h2 title={file.original_filename}>{file.original_filename}</h2>
          <div className="preview-modal__actions">
            <Button size="sm" variant="secondary" onClick={() => onDownload(file)}>
              Скачать
            </Button>
            <button className="preview-modal__close" onClick={onClose} aria-label="Закрыть">
              &times;
            </button>
          </div>
        </div>

        <div className="preview-modal__body">
          <Alert type="error" message={error} />

          {converted && !loading && !error && (
            <p className="preview-modal__notice">
              Документ конвертирован в PDF для просмотра. Скачивание — оригинальный файл.
            </p>
          )}

          {loading && (
            <div className="preview-modal__loading">
              <LoadingSpinner />
              {converted && <p>Конвертация документа, подождите...</p>}
            </div>
          )}

          {!loading && !error && previewType === 'pdf' && blobUrl && (
            <iframe
              className="preview-modal__iframe"
              src={blobUrl}
              title={file.original_filename}
            />
          )}

          {!loading && !error && previewType === 'image' && blobUrl && (
            <div className="preview-modal__image-wrap">
              <img src={blobUrl} alt={file.original_filename} />
            </div>
          )}

          {!loading && !error && previewType === 'text' && (
            <pre className="preview-modal__text">{textContent}</pre>
          )}
        </div>
      </div>
    </div>
  );
}
