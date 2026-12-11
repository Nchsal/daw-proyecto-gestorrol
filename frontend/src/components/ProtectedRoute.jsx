// frontend/src/components/ProtectedRoute.jsx
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ requiredRole }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  // 1. Si no hay sesión iniciada, redirigimos a /login
  // Guardamos en "state.from" la ruta de la que venía para poder devolverlo ahí tras hacer login
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 2. Si la ruta exige un rol específico (ej. 'admin') y el usuario no lo tiene,
  // lo redirigimos a la página principal
  if (requiredRole && user?.rol !== requiredRole) {
    return <Navigate to="/" replace />;
  }

  // 3. Si todo está en orden, renderizamos la ruta hija correspondiente
  return <Outlet />;
}