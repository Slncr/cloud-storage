import { formatDate } from '../../utils/format';
import './OnlineUsersPanel.css';

const ROLE_LABELS = {
  super_admin: 'Супер-админ',
  viewer: 'Просмотр',
  uploader: 'Загрузка',
};

export default function OnlineUsersPanel({ users, loading }) {
  return (
    <div className="online-users">
      <div className="online-users__header">
        <h3>
          <span className="online-users__dot" />
          Онлайн сейчас
        </h3>
        <span className="online-users__count">{users.length}</span>
      </div>

      {loading ? (
        <p className="online-users__loading">Загрузка...</p>
      ) : users.length === 0 ? (
        <p className="online-users__empty">Нет активных пользователей</p>
      ) : (
        <div className="online-users__list">
          {users.map((user) => (
            <div key={user.id} className="online-users__item">
              <div className="online-users__avatar">
                {(user.full_name || user.username).charAt(0).toUpperCase()}
              </div>
              <div className="online-users__info">
                <span className="online-users__name">{user.full_name || user.username}</span>
                <span className="online-users__meta">
                  {ROLE_LABELS[user.role]} · {formatDate(user.last_seen_at)}
                </span>
              </div>
              <span className="online-users__status" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
