// frontend/src/pages/AdminPage.jsx
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../services/apiClient';
import { AsyncStateView } from '../components/AsyncStateView';
import { StatusToast } from '../components/StatusToast';
import { parseApiError } from '../utils/apiErrors';

// Normaliza listas devueltas por distintos endpoints del backend
function extractList(payload, fallbackKey) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (fallbackKey && Array.isArray(payload?.[fallbackKey])) {
    return payload[fallbackKey];
  }
  return [];
}

export function AdminPage() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterText, setFilterText] = useState('');
  const [toast, setToast] = useState(null);

  // Carga el catálogo de campañas para supervisión administrativa
  const loadAdminOverview = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await apiClient.get('/campanas');
      setCampaigns(extractList(response.data, 'campanas'));
    } catch (err) {
      const parsed = parseApiError(
        err,
        'No se pudieron cargar los registros de administración.'
      );
      setError(parsed.message);
      setCampaigns([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminOverview();
  }, [loadAdminOverview]);

  // Filtrado en cliente por nombre o sistema de juego
  const filteredCampaigns = campaigns.filter((campana) => {
    const query = filterText.trim().toLowerCase();
    if (!query) return true;
    const nombre = (campana.nombre || '').toLowerCase();
    const sistema = (campana.sistemaJuego || '').toLowerCase();
    return nombre.includes(query) || sistema.includes(query);
  });

  function handleManualRefresh() {
    setToast(null);
    loadAdminOverview();
  }

  return (
    <main className="admin-page">
      <div className="page-nav">
        <Link to="/">← Volver al listado general</Link>
      </div>

      <StatusToast toast={toast} onClose={() => setToast(null)} />

      <header className="page-header">
        <div>
          <p className="eyebrow">Archivo de Administración</p>
          <h1>Panel de control</h1>
          <p className="subtitle">
            Supervisión de campañas activas, acceso rápido a sesiones y revisión de asistencia.
          </p>
        </div>

        <button type="button" onClick={handleManualRefresh} disabled={loading}>
          {loading ? 'Actualizando...' : 'Actualizar registros'}
        </button>
      </header>

      {/* Bloque de filtro accesible con su etiqueta <label> asociada */}
      <section className="admin-controls" aria-label="Filtros del panel de administración">
        <div className="form-group">
          <label htmlFor="admin-filter-campaigns">
            Filtrar campañas por título o sistema
          </label>
          <input
            id="admin-filter-campaigns"
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Ej. La Llamada de Cthulhu, D&D..."
            disabled={loading}
          />
        </div>
      </section>

      <section aria-labelledby="admin-campaigns-heading">
        <h2 id="admin-campaigns-heading">
          Campañas registradas ({filteredCampaigns.length})
        </h2>

        <AsyncStateView
          loading={loading}
          error={error}
          isEmpty={!loading && !error && filteredCampaigns.length === 0}
          onRetry={loadAdminOverview}
          loadingMessage="Cargando registros del archivo..."
          emptyMessage={
            filterText.trim()
              ? 'Ninguna campaña coincide con el filtro actual.'
              : 'No hay campañas registradas en el sistema.'
          }
        >
          <ul className="admin-list">
            {filteredCampaigns.map((campana) => (
              <li key={campana.id} className="editorial-card">
                <div className="editorial-card-header">
                  <h3>{campana.nombre}</h3>
                  {campana.sistemaJuego && (
                    <span className="badge">{campana.sistemaJuego}</span>
                  )}
                </div>

                {campana.descripcion && <p>{campana.descripcion}</p>}

                <div className="card-actions">
                  <Link
                    to={`/campanas/${campana.id}`}
                    state={{ campaign: campana }}
                    className="btn-link"
                  >
                    Gestionar sesiones y asistencia
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </AsyncStateView>
      </section>
    </main>
  );
}

export default AdminPage;