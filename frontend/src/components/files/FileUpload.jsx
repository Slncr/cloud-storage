import { useRef, useState } from 'react';
import Button from '../common/Button';
import Alert from '../common/Alert';
import './FileUpload.css';

export default function FileUpload({ onUpload }) {
  const inputRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleFiles(files) {
    if (!files || files.length === 0) return;
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      for (const file of files) {
        await onUpload(file);
      }
      setSuccess(`Загружено файлов: ${files.length}`);
      if (inputRef.current) inputRef.current.value = '';
    } catch (err) {
      setError(err.message || 'Ошибка загрузки');
    } finally {
      setLoading(false);
    }
  }

  function handleChange(e) {
    handleFiles(e.target.files);
  }

  function handleDrop(e) {
    e.preventDefault();
    handleFiles(e.dataTransfer.files);
  }

  return (
    <div className="file-upload">
      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={success} onClose={() => setSuccess('')} />

      <div
        className="file-upload__dropzone"
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
      >
        <p>Перетащите файлы сюда или</p>
        <Button
          variant="secondary"
          size="sm"
          disabled={loading}
          onClick={() => inputRef.current?.click()}
        >
          {loading ? 'Загрузка...' : 'Выбрать файлы'}
        </Button>
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          onChange={handleChange}
        />
      </div>
    </div>
  );
}
