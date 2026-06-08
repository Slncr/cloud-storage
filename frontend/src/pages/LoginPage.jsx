import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import LoginForm from '../components/auth/LoginForm';
import './LoginPage.css';

export default function LoginPage() {
  const { user, login } = useAuth();

  if (user) return <Navigate to="/" replace />;

  return (
    <div className="login-page">
      <LoginForm onSubmit={login} />
    </div>
  );
}
