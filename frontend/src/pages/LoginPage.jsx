// frontend/src/pages/LoginPage.jsx
import { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  // Estados controlados del formulario, visibilidad de clave y mensajes
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Detecta si venimos de una sesión expirada (/login?expired=true)
  const sessionExpired = searchParams.get('expired') === 'true';

  // Si veníamos de intentar entrar a una ruta protegida, volvemos ahí tras el login
  const destino = location.state?.from?.pathname || '/';

  async function handleSubmit(event) {
    // Evitamos la recarga por defecto del navegador
    event.preventDefault();
    setErrorMsg('');

    // Pequeña comprobación en cliente antes de lanzar la petición
    if (!email.trim() || !password.trim()) {
      setErrorMsg('Introduce tu correo electrónico y tu contraseña.');
      return;
    }

    try {
      await login({ email: email.trim(), password });
      navigate(destino, { replace: true });
    } catch (error) {
      // Extraemos el detalle de error del backend (formato RFC 9457) si está disponible
      const backendDetail =
        error.response?.data?.detail ||
        error.response?.data?.message ||
        'No se pudo iniciar sesión. Revisa tus datos o la conexión con el servidor.';
      setErrorMsg(backendDetail);
    }
  }

  return (
    <main className="login-container">
      <h1>Bienvenido al Gestor de Campañas de Rol</h1>
      <h2>Iniciar sesión</h2>
      

      {sessionExpired && !errorMsg && (
        <div role="alert" className="alert alert-warning">
          Tu sesión ha caducado. Vuelve a iniciar sesión para continuar.
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="alert alert-error">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="login-email">Correo electrónico</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ejemplo@correo.com"
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label htmlFor="login-password">Contraseña</label>
          <div className="password-field">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              disabled={loading}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              disabled={loading}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {showPassword ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
    </main>
  );
}

export default LoginPage;