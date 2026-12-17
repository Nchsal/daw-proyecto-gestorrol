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

// Normaliza textos para filtrar sin distinguir mayúsculas ni tildes
function normalizeFilterText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

// Obtiene una etiqueta legible del usuario propietario del cuaderno
function getOwnerLabel(campana) {
  if (campana?.usuario?.email) {
    return campana.usuario.email;
  }
  const ownerId = campana?.usuarioId ?? campana?.usuario_id;
  if (ownerId != null) {
    return `Usuario #${ownerId}`;
  }
  return 'Usuario no especificado';
}

export function AdminPage() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterText, setFilterText] = useState('');
  const [toast, setToast] = useState(null);

  // Carga el catálogo completo de campañas para supervisión administrativa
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

  // Filtrado en cliente por nombre, sistema o correo del usuario propietario
  const filteredCampaigns = campaigns.filter((campana) => {
    const query = normalizeFilterText(filterText);
    if (!query) return true;

    const nombre = normalizeFilterText(campana?.nombre);
    const sistema = normalizeFilterText(campana?.sistemaJuego);
    const propietario = normalizeFilterText(getOwnerLabel(campana));

    return (
      nombre.includes(query) ||
      sistema.includes(query) ||
      propietario.includes(query)
    );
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
            Supervisión de cuadernos registrados, usuario propietario de cada uno y acceso a sesiones.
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
            Filtrar cuadernos por título, sistema o usuario propietario
          </label>
          <input
            id="admin-filter-campaigns"
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Ej. Strahd, D&D, correo@ejemplo.com..."
            disabled={loading}
          />
        </div>
      </section>

      <section aria-labelledby="admin-campaigns-heading">
        <h2 id="admin-campaigns-heading">
          Cuadernos registrados ({filteredCampaigns.length})
        </h2>

        <AsyncStateView
          loading={loading}
          error={error}
          isEmpty={!loading && !error && filteredCampaigns.length === 0}
          onRetry={loadAdminOverview}
          loadingMessage="Cargando registros del archivo..."
          emptyMessage={
            filterText.trim()
              ? 'Ningún cuaderno coincide con el filtro actual.'
              : 'No hay cuadernos registrados en el sistema.'
          }
        >
          <ul className="admin-list">
            {filteredCampaigns.map((campana) => {
              const ownerLabel = getOwnerLabel(campana);

              return (
                <li key={campana.id} className="editorial-card">
                  <div className="editorial-card-header">
                    <h3>{campana.nombre}</h3>
                    <div className="card-meta">
                      <span className="badge">Propietario: {ownerLabel}</span>
                      {campana.sistemaJuego && (
                        <span className="badge">{campana.sistemaJuego}</span>
                      )}
                    </div>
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
              );
            })}
          </ul>
        </AsyncStateView>
      </section>
    </main>
  );
}

export default AdminPage;