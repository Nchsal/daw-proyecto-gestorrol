// frontend/src/App.jsx
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';

// Vista inicial temporal para comprobar sesión, rol y logout mientras armamos las pantallas definitivas
function HomePlaceholder() {
  const { user, isAdmin, logout } = useAuth();

  return (
    <main>
      <h1>Panel inicial</h1>
      <p>
        Sesión activa: <strong>{user?.email}</strong> (rol: <strong>{user?.rol}</strong>)
      </p>
      {isAdmin && <p>Tienes permisos de administrador.</p>}
      <button type="button" onClick={logout}>
        Cerrar sesión
      </button>
    </main>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Ruta pública de acceso */}
          <Route path="/login" element={<LoginPage />} />

          {/* Rutas protegidas: exigen sesión iniciada */}
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<HomePlaceholder />} />
          </Route>

          {/* Cualquier otra ruta redirige a la raíz (que a su vez protege el acceso) */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;