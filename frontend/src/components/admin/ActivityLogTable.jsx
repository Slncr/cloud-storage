import { formatDate } from '../../utils/format';
import './ActivityLogTable.css';

const ACTION_LABELS = {
  login: 'Вход',
  login_failed: 'Неудачный вход',
  logout: 'Выход',
  file_preview: 'Просмотр',
  file_download: 'Скачивание',
  file_upload: 'Загрузка',
  file_delete: 'Удаление файла',
  folder_create: 'Создание раздела',
  folder_update: 'Изменение раздела',
  folder_delete: 'Удаление раздела',
  user_create: 'Создание пользователя',
  user_update: 'Изменение пользователя',
  user_delete: 'Удаление пользователя',
  permission_change: 'Изменение доступа',
};

const ACTION_FILTERS = [
  { id: '', label: 'Все события' },
  { id: 'login', label: 'Входы' },
  { id: 'logout', label: 'Выходы' },
  { id: 'login_failed', label: 'Неудачные входы' },
  { id: 'file_preview', label: 'Просмотры' },
  { id: 'file_download', label: 'Скачивания' },
  { id: 'file_upload', label: 'Загрузки' },
  { id: 'permission_change', label: 'Доступ' },
];

export default function ActivityLogTable({ logs, actionFilter, onFilterChange, loading }) {
  return (
    <div className="activity-log">
      <div className="activity-log__filters">
        {ACTION_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`activity-log__filter ${actionFilter === f.id ? 'activity-log__filter--active' : ''}`}
            onClick={() => onFilterChange(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="activity-log__loading">Загрузка журнала...</p>
      ) : logs.length === 0 ? (
        <p className="activity-log__empty">Записей нет</p>
      ) : (
        <div className="activity-log__table">
          <div className="activity-log__header">
            <span>Время</span>
            <span>Пользователь</span>
            <span>Действие</span>
            <span>Объект</span>
            <span>IP</span>
          </div>
          {logs.map((log) => (
            <div key={log.id} className="activity-log__row">
              <span className="activity-log__time">{formatDate(log.created_at)}</span>
              <span>{log.username || '—'}</span>
              <span className={`activity-log__action activity-log__action--${log.action}`}>
                {ACTION_LABELS[log.action] || log.action}
              </span>
              <span className="activity-log__resource" title={log.resource_name || ''}>
                {log.resource_name || '—'}
              </span>
              <span className="activity-log__ip">{log.ip_address || '—'}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
