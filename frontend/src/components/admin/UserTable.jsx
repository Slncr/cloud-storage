import Button from '../common/Button';
import './UserTable.css';

const ROLE_LABELS = {
  super_admin: 'Супер-админ',
  viewer: 'Просмотр',
  uploader: 'Загрузка',
};

export default function UserTable({ users, onEdit, onDelete }) {
  if (!users || users.length === 0) {
    return <p className="user-table__empty">Нет пользователей</p>;
  }

  return (
    <div className="user-table">
      <div className="user-table__header">
        <span>Логин</span>
        <span>Имя</span>
        <span>Роль</span>
        <span>Статус</span>
        <span>Действия</span>
      </div>
      {users.map((user) => (
        <div key={user.id} className="user-table__row">
          <span>{user.username}</span>
          <span>{user.full_name || '—'}</span>
          <span>{ROLE_LABELS[user.role]}</span>
          <span className={user.is_active ? 'user-table__active' : 'user-table__inactive'}>
            {user.is_active ? 'Активен' : 'Отключён'}
          </span>
          <span className="user-table__actions">
            <Button size="sm" variant="secondary" onClick={() => onEdit(user)}>
              Изменить
            </Button>
            <Button size="sm" variant="danger" onClick={() => onDelete(user)}>
              Удалить
            </Button>
          </span>
        </div>
      ))}
    </div>
  );
}
