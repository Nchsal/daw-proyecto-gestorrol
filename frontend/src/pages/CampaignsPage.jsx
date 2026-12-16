// frontend/src/pages/CampaignsPage.jsx
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { AsyncStateView } from '../components/AsyncStateView';
import { StatusToast } from '../components/StatusToast';
import { parseApiError } from '../utils/apiErrors';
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
 * Devuelve la fecha local actual en formato YYYY-MM-DD para inicializar el campo date.
 */
function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Construye el estado inicial del formulario de alta de campaña.
 */
function buildCreateCampaignForm() {
  return {
    nombre: '',
    sistemaJuego: 'D&D 5.5',
    fechaInicio: getTodayDateString(),
    descripcion: '',
    esPublico: false,
  };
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

  // Controla el despliegue del formulario de alta para no recargar el listado por defecto
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState(() => buildCreateCampaignForm());
  const [fieldErrors, setFieldErrors] = useState({});
  const [submittingCreate, setSubmittingCreate] = useState(false);

  // Notificación visual para éxito o error en operaciones mutadoras
  const [toast, setToast] = useState(null);

  // Carga el catálogo de cuadernos y mesas de campaña del usuario
  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await apiClient.get('/campanas');
      setCampaigns(extractCampaigns(response.data));
    } catch (err) {
      const parsed = parseApiError(
        err,
        'No se pudieron cargar las campañas. Comprueba tu conexión o inténtalo de nuevo.'
      );
      setError(parsed.message);
      setCampaigns([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  function openCreateForm() {
    setShowCreateForm(true);
    setFieldErrors({});
    setToast(null);
  }

  function closeCreateForm() {
    setShowCreateForm(false);
    setFieldErrors({});
    setFormData(buildCreateCampaignForm());
  }

  function handleFieldChange(event) {
    const { name, type, value, checked } = event.target;
    const nextValue = type === 'checkbox' ? checked : value;

    setFormData((prev) => ({ ...prev, [name]: nextValue }));

    // Limpia el error específico del campo al corregirlo
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  }

  async function handleCreateCampaign(event) {
    event.preventDefault();
    setSubmittingCreate(true);
    setFieldErrors({});
    setToast(null);

    const trimmedName = formData.nombre.trim();
    const trimmedSystem = formData.sistemaJuego.trim();
    const trimmedDescription = formData.descripcion.trim();

    const payload = {
      nombre: trimmedName,
      sistemaJuego: trimmedSystem || 'D&D 5.5',
      ...(formData.fechaInicio && { fechaInicio: formData.fechaInicio }),
      ...(trimmedDescription !== '' && { descripcion: trimmedDescription }),
      esPublico: Boolean(formData.esPublico),
    };

    try {
      const response = await apiClient.post('/campanas', payload);
      const createdCampaign = response.data?.data ?? response.data;

      if (createdCampaign && typeof createdCampaign === 'object') {
        setCampaigns((prev) => [createdCampaign, ...prev]);
      } else {
        await fetchCampaigns();
      }

      closeCreateForm();
      setToast({
        type: 'success',
        message: response.data?.message || 'Campaña creada con éxito.',
      });
    } catch (err) {
      const parsed = parseApiError(err, 'No se pudo crear la campaña.');
      setFieldErrors(parsed.fieldErrors);
      setToast({
        type: 'error',
        message: parsed.message,
      });
    } finally {
      setSubmittingCreate(false);
    }
  }

  const isBusy = loading || submittingCreate;

  return (
    <main className="campaigns-page">
      <StatusToast toast={toast} onClose={() => setToast(null)} />

      <header className="page-header">
        <div>
          <p className="eyebrow">Cuadernos y Mesas de Juego</p>
          <h1>Campañas</h1>
          <p className="subtitle">
            Consulta tus diarios de sesión, registra nuevas partidas y gestiona la asistencia de los personajes en mesa.
          </p>
        </div>

        <div className="card-actions">
          {!showCreateForm && (
            <button
              type="button"
              className="btn-accent"
              onClick={openCreateForm}
              disabled={isBusy}
            >
              Nueva campaña
            </button>
          )}
          <button type="button" onClick={fetchCampaigns} disabled={isBusy}>
            {loading ? 'Cargando...' : 'Recargar'}
          </button>
        </div>
      </header>

      {/* Formulario desplegable bajo demanda para crear un cuaderno o mesa de campaña */}
      {showCreateForm && (
        <section className="campaign-form-section" aria-labelledby="new-campaign-heading">
          <div className="editorial-card-header">
            <h2 id="new-campaign-heading">Nueva campaña</h2>
            <button type="button" onClick={closeCreateForm} disabled={submittingCreate}>
              Cancelar
            </button>
          </div>

          <form onSubmit={handleCreateCampaign} noValidate>
            <div className="form-group">
              <label htmlFor="campana-nombre">Nombre de la campaña</label>
              <input
                id="campana-nombre"
                name="nombre"
                type="text"
                maxLength={100}
                required
                placeholder="Ej. Las Máscaras de Nyarlathotep"
                value={formData.nombre}
                onChange={handleFieldChange}
                disabled={submittingCreate}
              />
              {fieldErrors.nombre && (
                <p role="alert" className="field-error">
                  {fieldErrors.nombre}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="campana-sistema">Sistema de juego</label>
              <input
                id="campana-sistema"
                name="sistemaJuego"
                type="text"
                maxLength={50}
                value={formData.sistemaJuego}
                onChange={handleFieldChange}
                disabled={submittingCreate}
              />
              {fieldErrors.sistemaJuego && (
                <p role="alert" className="field-error">
                  {fieldErrors.sistemaJuego}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="campana-fecha">Fecha de inicio</label>
              <input
                id="campana-fecha"
                name="fechaInicio"
                type="date"
                value={formData.fechaInicio}
                onChange={handleFieldChange}
                disabled={submittingCreate}
              />
              {fieldErrors.fechaInicio && (
                <p role="alert" className="field-error">
                  {fieldErrors.fechaInicio}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="campana-descripcion">Descripción (opcional)</label>
              <textarea
                id="campana-descripcion"
                name="descripcion"
                rows="3"
                value={formData.descripcion}
                onChange={handleFieldChange}
                disabled={submittingCreate}
              />
              {fieldErrors.descripcion && (
                <p role="alert" className="field-error">
                  {fieldErrors.descripcion}
                </p>
              )}
            </div>

            <div className="form-group">
              <label className="checkbox-label">
                <input
                  name="esPublico"
                  type="checkbox"
                  checked={formData.esPublico}
                  onChange={handleFieldChange}
                  disabled={submittingCreate}
                />
                <span>Visible en el catálogo público</span>
              </label>
            </div>

            <div className="session-edit-actions">
              <button type="submit" disabled={submittingCreate}>
                {submittingCreate ? 'Creando campaña...' : 'Guardar campaña'}
              </button>
              <button type="button" onClick={closeCreateForm} disabled={submittingCreate}>
                Cancelar
              </button>
            </div>
          </form>
        </section>
      )}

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