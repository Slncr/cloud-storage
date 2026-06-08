import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import * as auditApi from '../../api/auditApi';
import Button from '../common/Button';
import logo from './Primary Logo.png';
import './Header.css';

const ROLE_LABELS = {
  super_admin: 'Супер-админ',
  viewer: 'Просмотр',
  uploader: 'Загрузка',
};

export default function Header() {
  const { user, logout, isSuperAdmin } = useAuth();
  const location = useLocation();
  const [onlineCount, setOnlineCount] = useState(0);

  useEffect(() => {
    if (!isSuperAdmin) return undefined;

    const loadOnlineCount = () => {
      auditApi.fetchOnlineUsers().then((users) => setOnlineCount(users.length)).catch(() => {});
    };

    loadOnlineCount();
    const intervalId = setInterval(loadOnlineCount, 60_000);
    return () => clearInterval(intervalId);
  }, [isSuperAdmin]);

  return (
    <header className="header">
      <Link to="/" className="header__brand">
        <img src={logo} alt="Логотип" className="header__logo" />
        <div className="header__brand-text">
          <span className="header__title">Юр. Документы</span>
          <span className="header__subtitle">Облачное хранилище</span>
        </div>
      </Link>

      <nav className="header__nav">
        <Link to="/" className={`header__nav-link ${location.pathname === '/' ? 'header__nav-link--active' : ''}`}>
          Хранилище
        </Link>
        {isSuperAdmin && (
          <Link
            to="/admin"
            className={`header__nav-link ${location.pathname === '/admin' ? 'header__nav-link--active' : ''}`}
          >
            Администрирование
            {onlineCount > 0 && <span className="header__online-badge">{onlineCount}</span>}
          </Link>
        )}
      </nav>

      <div className="header__user">
        <div className="header__avatar">
          {(user?.full_name || user?.username || '?').charAt(0).toUpperCase()}
        </div>
        <div className="header__user-info">
          <span className="header__username">{user?.full_name || user?.username}</span>
          <span className="header__role">{ROLE_LABELS[user?.role]}</span>
        </div>
        <Button variant="ghost" size="sm" onClick={logout}>
          Выйти
        </Button>
      </div>
    </header>
  );
}
