// frontend/src/pages/CampaignsPage.jsx
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../services/apiClient';
import { AsyncStateView } from '../components/AsyncStateView';

/**
 * Normaliza el cuerpo de la respuesta de la API para devolver siempre un array,
 * independientemente de si el backend responde con el array directo o envuelto en una propiedad.
 */
function extractCampaigns(payload) {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (Array.isArray(payload?.data)) {
    return payload.data;
  }
  if (Array.isArray(payload?.campanas)) {
    return payload.campanas;
  }
  return [];
}

export function CampaignsPage() {
  // Estado con la lista de campañas devueltas por el backend
  const [campaigns, setCampaigns] = useState([]);
  // Indica si hay una petición de carga en curso para mostrar el estado de carga
  const [loading, setLoading] = useState(true);
  // Guarda un mensaje legible si falla la petición (red, 4xx o 5xx)
  const [error, setError] = useState('');

  // Memorizamos la función con useCallback para poder invocarla tanto en useEffect
  // como al pulsar "Recargar" o "Reintentar" sin recrear la función en cada render
  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      // apiClient ya incluye la URL base (/api/v1) y el token Bearer si existe sesión activa
      const response = await apiClient.get('/campanas');
      setCampaigns(extractCampaigns(response.data));
    } catch (err) {
      // Priorizamos el detalle del error RFC 9457 si el backend lo envía
      const message =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'No se pudieron cargar las campañas. Comprueba tu conexión o inténtalo de nuevo.';
      setError(message);
      setCampaigns([]);
    } finally {
      // Cerramos siempre el estado de carga al terminar (con éxito o error)
      setLoading(false);
    }
  }, []);

  // Ejecuta la carga inicial de campañas al montar el componente
  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  return (
    <section className="campaigns-page">
      <header className="page-header">
        <h1>Campañas</h1>
        {/* Deshabilitamos el botón mientras carga para evitar envíos o lecturas duplicadas */}
        <button type="button" onClick={fetchCampaigns} disabled={loading}>
          Recargar
        </button>
      </header>

      {/* Gestiona de forma centralizada la carga, el error con reintento y el listado vacío */}
      <AsyncStateView
        loading={loading}
        error={error}
        isEmpty={!loading && !error && campaigns.length === 0}
        onRetry={fetchCampaigns}
        loadingMessage="Cargando campañas..."
        emptyMessage="No hay campañas disponibles todavía."
      >
        <ul className="campaigns-list">
          {campaigns.map((campana) => (
            <li key={campana.id} className="campaign-card">
              <h2>{campana.nombre}</h2>
              {campana.sistemaJuego && <p>Sistema: {campana.sistemaJuego}</p>}
              {campana.descripcion && <p>{campana.descripcion}</p>}
              {/* Navega al detalle de la campaña y pasa el objeto inicial en state para evitar esperar si ya lo tenemos */}
              <Link to={`/campanas/${campana.id}`} state={{ campaign: campana }}>
                Ver sesiones
              </Link>
            </li>
          ))}
        </ul>
      </AsyncStateView>
    </section>
  );
}

export default CampaignsPage;