import { useState } from 'react';
import Button from '../common/Button';
import Alert from '../common/Alert';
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
      <h1 className="login-form__title">Вход в систему</h1>
      <p className="login-form__subtitle">Облачное хранилище юридических документов</p>

      <Alert type="error" message={error} onClose={() => setError('')} />

      <label className="login-form__field">
        <span>Логин</span>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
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
          required
        />
      </label>

      <Button type="submit" size="lg" disabled={loading} className="login-form__submit">
        {loading ? 'Вход...' : 'Войти'}
      </Button>
    </form>
  );
}
