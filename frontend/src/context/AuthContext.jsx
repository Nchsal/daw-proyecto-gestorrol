// frontend/src/context/AuthContext.jsx
import { createContext, useContext, useState } from 'react';
import { apiClient } from '../services/apiClient';

// Claves que usaremos en localStorage para persistir sesión al recargar
const TOKEN_KEY = 'auth_token';
const USER_KEY = 'auth_user';

// Creamos el contexto (el "canal" compartido entre componentes)
const AuthContext = createContext(null);

// Función auxiliar para leer el usuario guardado en localStorage de forma segura
function leerUsuarioGuardado() {
  try {
    const rawUser = localStorage.getItem(USER_KEY);
    return rawUser ? JSON.parse(rawUser) : null;
  } catch {
    // Si alguna vez el JSON estuviera corrupto, limpiamos para evitar fallos
    localStorage.removeItem(USER_KEY);
    return null;
  }
}

export function AuthProvider({ children }) {
  // Inicializamos el token desde localStorage (así apiClient ya lo tendrá disponible)
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  // Inicializamos el usuario desde localStorage para mantener su rol tras recargar
  const [user, setUser] = useState(() => leerUsuarioGuardado());
  // Indicamos si se está procesando una petición de login
  const [loading, setLoading] = useState(false);

  // Inicia sesión contra el backend y guarda token + datos de usuario
  async function login(credentials) {
    setLoading(true);
    try {
      // apiClient ya tiene baseURL con /api/v1, así que llamamos a /auth/login
      const response = await apiClient.post('/auth/login', credentials);

      // Tu backend responde con: { message, data: { token, user: { id, email, rol } } }
      const receivedToken = response.data?.data?.token;
      const receivedUser = response.data?.data?.user ?? null;

      if (!receivedToken) {
        throw new Error('La respuesta del servidor no incluyó un token de sesión.');
      }

      // Guardamos en localStorage para persistir entre recargas
      localStorage.setItem(TOKEN_KEY, receivedToken);
      if (receivedUser) {
        localStorage.setItem(USER_KEY, JSON.stringify(receivedUser));
      } else {
        localStorage.removeItem(USER_KEY);
      }

      // Actualizamos el estado reactivo de React
      setToken(receivedToken);
      setUser(receivedUser);

      return receivedUser;
    } finally {
      // Pase lo que pase (éxito o error), apagamos el indicador de carga del login
      setLoading(false);
    }
  }

  // Cierra sesión limpiando almacenamiento local y estado de React
  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }

  // Valores derivados útiles para toda la aplicación
  const isAuthenticated = Boolean(token);
  const isAdmin = user?.rol === 'admin';

  // Exponemos el estado y las acciones a todos los componentes envueltos por AuthProvider
  const value = {
    token,
    user,
    loading,
    isAuthenticated,
    isAdmin,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Hook personalizado para consumir el contexto de forma cómoda y segura
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de un <AuthProvider>.');
  }
  return context;
}