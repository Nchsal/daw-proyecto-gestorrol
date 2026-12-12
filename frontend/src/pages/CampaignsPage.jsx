// frontend/src/pages/CampaignsPage.jsx
import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '../services/apiClient';
import { AsyncStateView } from '../components/AsyncStateView';


/**
 * Normaliza la respuesta de la API para devolver siempre un array de campañas,
 * tanto si el backend responde con el array directo como si lo envuelve en un objeto.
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
  // Estados principales para controlar la petición asíncrona y la lista de datos
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Memorizamos la función con useCallback para poder reutilizarla tanto en useEffect
  // como en el botón "Reintentar" sin provocar bucles de re-renderizado
  const fetchCampaigns = useCallback(async () => {
    // Reiniciamos el estado antes de cada intento de carga
    setLoading(true);
    setError('');

    try {
      // apiClient ya añade la baseURL y la cabecera Authorization: Bearer <token>
      const response = await apiClient.get('/campanas');
      setCampaigns(extractCampaigns(response.data));
    } catch (err) {
      // Priorizamos el detalle del error RFC 9457 del backend si existe
      const message =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'No se pudieron cargar las campañas. Comprueba tu conexión o inténtalo de nuevo.';
      setError(message);
      setCampaigns([]);
    } finally {
      // Se ejecuta siempre (tanto si hubo éxito como si falló) para cerrar el estado de carga
      setLoading(false);
    }
  }, []);

  // Lanzamos la carga inicial al montar el componente en pantalla
  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  return (
    <section className="campaigns-page">
      <header className="page-header">
        <h1>Campañas</h1>
        {/* Desactivamos el botón mientras carga para evitar peticiones duplicadas */}
        <button type="button" onClick={fetchCampaigns} disabled={loading}>
          Recargar
        </button>
      </header>

      {/* Delegamos en AsyncStateView el renderizado condicional de carga, error y vacío */}
      <AsyncStateView
        loading={loading}
        error={error}
        isEmpty={!loading && !error && campaigns.length === 0}
        onRetry={fetchCampaigns}
        loadingMessage="Cargando campañas..."
        emptyMessage="No hay campañas disponibles todavía."
      >
        {/* Este bloque solo se muestra cuando loading es false, no hay error y hay campañas */}
        <ul className="campaigns-list">
          {campaigns.map((campana) => (
            <li key={campana.id} className="campaign-card">
              <h2>{campana.nombre}</h2>
              {campana.sistemaJuego && <p>Sistema: {campana.sistemaJuego}</p>}
              {campana.descripcion && <p>{campana.descripcion}</p>}
            </li>
          ))}
        </ul>
      </AsyncStateView>
    </section>
  );
}

export default CampaignsPage;