import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Button from '../common/Button';
import './Header.css';

const ROLE_LABELS = {
  super_admin: 'Супер-админ',
  viewer: 'Просмотр',
  uploader: 'Загрузка',
};

export default function Header() {
  const { user, logout, isSuperAdmin } = useAuth();

  return (
    <header className="header">
      <div className="header__brand">
        <Link to="/">Юр. Документы</Link>
      </div>
      <nav className="header__nav">
        <Link to="/">Хранилище</Link>
        {isSuperAdmin && <Link to="/admin">Администрирование</Link>}
      </nav>
      <div className="header__user">
        <span className="header__username">
          {user?.full_name || user?.username}
          <span className="header__role">{ROLE_LABELS[user?.role]}</span>
        </span>
        <Button variant="ghost" size="sm" onClick={logout}>
          Выйти
        </Button>
      </div>
    </header>
  );
}
