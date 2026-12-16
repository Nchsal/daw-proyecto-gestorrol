// frontend/src/pages/CampaignsPage.jsx
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { AsyncStateView } from '../components/AsyncStateView';
import directorIcon from '../assets/icons/director.png';
import jugadorIcon from '../assets/icons/jugador.png';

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

/**
 * Determina el rol contextual en la mesa/campaña a partir de los datos disponibles
 * del usuario autenticado y de la campaña (con respaldo seguro a Jugador si no hay creador explícito).
 */
function resolveMesaRole(campana, currentUser) {
  const ownerId = campana?.usuarioId ?? campana?.usuario_id ?? campana?.creadorId;
  const userId = currentUser?.id ?? currentUser?.userId;

  if (ownerId != null && userId != null && Number(ownerId) === Number(userId)) {
    return {
      key: 'director',
      label: 'Director de Juego',
      icon: directorIcon,
    };
  }

  return {
    key: 'jugador',
    label: 'Jugador',
    icon: jugadorIcon,
  };
}

export function CampaignsPage() {
  const { user } = useAuth();
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Carga el catálogo de cuadernos y mesas de campaña del usuario
  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await apiClient.get('/campanas');
      setCampaigns(extractCampaigns(response.data));
    } catch (err) {
      const message =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'No se pudieron cargar las campañas. Comprueba tu conexión o inténtalo de nuevo.';
      setError(message);
      setCampaigns([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  return (
    <main className="campaigns-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Cuadernos y Mesas de Juego</p>
          <h1>Campañas</h1>
          <p className="subtitle">
            Consulta tus diarios de sesión, registra nuevas partidas y gestiona la asistencia de los personajes en mesa.
          </p>
        </div>

        <button type="button" onClick={fetchCampaigns} disabled={loading}>
          {loading ? 'Cargando...' : 'Recargar'}
        </button>
      </header>

      <AsyncStateView
        loading={loading}
        error={error}
        isEmpty={!loading && !error && campaigns.length === 0}
        onRetry={fetchCampaigns}
        loadingMessage="Cargando cuadernos de campaña..."
        emptyMessage="No hay campañas disponibles todavía."
      >
        <ul className="campaigns-list">
          {campaigns.map((campana) => {
            const mesaRole = resolveMesaRole(campana, user);

            return (
              <li key={campana.id} className="campaign-card">
                <div className="editorial-card-header">
                  <h2>{campana.nombre}</h2>

                  <div className="card-meta">
                    <span className="role-badge" title={`Rol en mesa: ${mesaRole.label}`}>
                      <img
                        src={mesaRole.icon}
                        alt=""
                        aria-hidden="true"
                        className="ui-icon ui-icon--role"
                      />
                      <span>{mesaRole.label}</span>
                    </span>

                    {campana.sistemaJuego && (
                      <span className="badge">{campana.sistemaJuego}</span>
                    )}
                  </div>
                </div>

                {campana.descripcion && <p>{campana.descripcion}</p>}

                {/* Dos accesos diferenciados en formato botón: listado limpio vs alta de sesión */}
                <div className="card-actions">
                  <Link
                    to={`/campanas/${campana.id}`}
                    state={{ campaign: campana }}
                    className="btn-link"
                  >
                    Ver sesiones
                  </Link>

                  <Link
                    to={`/campanas/${campana.id}?crear=true`}
                    state={{ campaign: campana }}
                    className="btn-secondary-link"
                  >
                    Nueva sesión
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      </AsyncStateView>
    </main>
  );
}

export default CampaignsPage;