// frontend/src/App.jsx
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { CampaignsPage } from './pages/CampaignsPage';
import { CampaignDetailPage } from './pages/CampaignDetailPage';
import { AdminPage } from './pages/AdminPage';

// Barra superior con datos de sesión, acceso admin (si procede) y cierre de sesión
function SessionBar() {
  const { user, isAdmin, logout } = useAuth();

  return (
    <header className="session-bar">
      <div className="session-info">
        <span>
          Sesión: <strong>{user?.email}</strong> ({user?.rol})
        </span>
      </div>

      <nav className="session-actions" aria-label="Navegación principal">
        <Link to="/">Campañas</Link>
        {isAdmin && <Link to="/admin">Panel Admin</Link>}
        <button type="button" onClick={logout}>
          Cerrar sesión
        </button>
      </nav>
    </header>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Ruta pública de acceso */}
          <Route path="/login" element={<LoginPage />} />

          {/* Rutas privadas: exigen sesión iniciada (user o admin) */}
          <Route element={<ProtectedRoute />}>
            <Route
              path="/"
              element={
                <>
                  <SessionBar />
                  <CampaignsPage />
                </>
              }
            />
            <Route
              path="/campanas/:id"
              element={
                <>
                  <SessionBar />
                  <CampaignDetailPage />
                </>
              }
            />
          </Route>

          {/* Rutas administrativas: exigen rol 'admin' */}
          <Route element={<ProtectedRoute requiredRole="admin" />}>
            <Route
              path="/admin"
              element={
                <>
                  <SessionBar />
                  <AdminPage />
                </>
              }
            />
          </Route>

          {/* Cualquier otra ruta redirige a la raíz */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;