import './LoadingSpinner.css';

export default function LoadingSpinner() {
  return (
    <div className="loading-spinner">
      <div className="loading-spinner__circle" />
      <span>Загрузка...</span>
    </div>
  );
}
