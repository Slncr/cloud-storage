import './Alert.css';

export default function Alert({ type = 'error', message, onClose }) {
  if (!message) return null;

  return (
    <div className={`alert alert--${type}`}>
      <span>{message}</span>
      {onClose && (
        <button className="alert__close" onClick={onClose} aria-label="Закрыть">
          &times;
        </button>
      )}
    </div>
  );
}
