import { useState } from 'react';
import Button from '../common/Button';
import Alert from '../common/Alert';
import logo from '../layout/Primary Logo.png';
import './LoginForm.css';

export default function LoginForm({ onSubmit }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onSubmit(username, password);
    } catch (err) {
      setError(err.message || 'Ошибка входа');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      <div className="login-form__brand">
        <img src={logo} alt="Логотип" className="login-form__logo" />
        <h1 className="login-form__title">Юридические документы</h1>
        <p className="login-form__subtitle">Безопасное облачное хранилище</p>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />

      <label className="login-form__field">
        <span>Логин</span>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          placeholder="Введите логин"
          required
        />
      </label>

      <label className="login-form__field">
        <span>Пароль</span>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          placeholder="Введите пароль"
          required
        />
      </label>

      <Button type="submit" size="lg" disabled={loading} className="login-form__submit">
        {loading ? 'Вход...' : 'Войти в систему'}
      </Button>
    </form>
  );
}
