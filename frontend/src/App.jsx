// frontend/src/App.jsx
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { CampaignsPage } from './pages/CampaignsPage';
import { CampaignDetailPage } from './pages/CampaignDetailPage';

// Pequeña barra superior para mantener visibles los datos de sesión y el cierre de sesión
function SessionBar() {
  const { user, isAdmin, logout } = useAuth();

  return (
    <header className="session-bar">
      <span>
        Sesión activa: <strong>{user?.email}</strong> (rol: <strong>{user?.rol}</strong>)
        {isAdmin && ' · Admin'}
      </span>
      <button type="button" onClick={logout}>
        Cerrar sesión
      </button>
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

          {/* Rutas protegidas: exigen sesión iniciada */}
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

          {/* Cualquier otra ruta redirige a la raíz (que a su vez protege el acceso) */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;