// frontend/src/services/apiClient.js
import axios from 'axios';

// Obtenemos la URL base de la API desde las variables de entorno de Vite
const apiUrl = import.meta.env.VITE_API_URL;

// Avisamos en la consola de desarrollo si falta VITE_API_URL por despiste
if (!apiUrl) {
  console.warn(
    '[apiClient] La variable de entorno VITE_API_URL no está definida. Revisa tu archivo .env.local o la configuración de despliegue.'
  );
}

// Creamos una única instancia centralizada de Axios para toda la aplicación
export const apiClient = axios.create({
  baseURL: apiUrl,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // Tiempo máximo de espera de la petición: 10 segundos (10000 ms)
});

// Interceptor de petición: se ejecuta justo antes de enviar cada petición al backend
apiClient.interceptors.request.use(
  (config) => {
    // Leemos el token guardado en el navegador con la clave acordada
    const token = localStorage.getItem('auth_token');

    // Si existe un token, lo adjuntamos en la cabecera Authorization como Bearer token
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    // Si ocurre un error al preparar la petición, rechazamos la promesa
    return Promise.reject(error);
  }
);

// Interceptor de respuesta: se ejecuta cuando llega respuesta del servidor o falla
apiClient.interceptors.response.use(
  (response) => {
    // Si la respuesta es correcta (2xx), la devolvemos tal cual
    return response;
  },
  (error) => {
    const status = error.response?.status;
    // Evitamos forzar la redirección si el 401 ocurrió en la propia ruta de login
    const esPeticionLogin = error.config?.url?.includes('/auth/login');

    // Si el servidor responde 401 (token inválido o expirado) fuera del login,
    // limpiamos el token y redirigimos a /login?expired=true
    if (status === 401 && !esPeticionLogin) {
      localStorage.removeItem('auth_token');

      if (window.location.pathname !== '/login') {
        window.location.href = '/login?expired=true';
      }
    }

    // Devolvemos el error rechazado para que cada vista/componente pueda manejarlo
    // (por ejemplo, mostrar errores 422 campo a campo, 403, 404, 500 o fallo de red)
    return Promise.reject(error);
  }
);

export default apiClient;