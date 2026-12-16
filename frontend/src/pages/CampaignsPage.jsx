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
 * Formatea una fecha ISO o Date a YYYY-MM-DD para rellenar el input de tipo date.
 */
function formatDateInput(rawDate) {
  if (!rawDate) return '';
  return String(rawDate).slice(0, 10);
}

/**
 * Construye el estado inicial del formulario de alta de campaña/cuaderno.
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
 * Construye el estado del formulario de edición a partir de una campaña existente.
 */
function buildEditCampaignForm(campana) {
  return {
    nombre: campana?.nombre ?? '',
    sistemaJuego: campana?.sistemaJuego ?? 'D&D 5.5',
    fechaInicio: formatDateInput(campana?.fechaInicio),
    descripcion: campana?.descripcion ?? '',
    esPublico: Boolean(campana?.esPublico),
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

  // Formulario desplegable bajo demanda para crear un nuevo cuaderno de campaña
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState(() => buildCreateCampaignForm());
  const [fieldErrors, setFieldErrors] = useState({});
  const [submittingCreate, setSubmittingCreate] = useState(false);

  // Menú contextual de tres puntos por tarjeta (guarda el id de la campaña abierta)
  const [openMenuId, setOpenMenuId] = useState(null);

  // Edición de una campaña existente
  const [editingCampaignId, setEditingCampaignId] = useState(null);
  const [editFormData, setEditFormData] = useState(null);
  const [editFieldErrors, setEditFieldErrors] = useState({});
  const [submittingEdit, setSubmittingEdit] = useState(false);

  // Segunda confirmación explícita para borrar una campaña
  const [deletingCampaignId, setDeletingCampaignId] = useState(null);
  const [submittingDeleteId, setSubmittingDeleteId] = useState(null);

  // Notificación visual para éxito o error en operaciones mutadoras
  const [toast, setToast] = useState(null);

  // Carga el catálogo de cuadernos de campaña del usuario
  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await apiClient.get('/campanas');
      setCampaigns(extractCampaigns(response.data));
    } catch (err) {
      const parsed = parseApiError(
        err,
        'No se pudieron cargar los cuadernos de campaña. Comprueba tu conexión o inténtalo de nuevo.'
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

  // Cierra el menú de tres puntos al pulsar Escape
  useEffect(() => {
    if (openMenuId == null) return;

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setOpenMenuId(null);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openMenuId]);

  function openCreateForm() {
    setShowCreateForm(true);
    setOpenMenuId(null);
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
        message: response.data?.message || 'Cuaderno de campaña creado con éxito.',
      });
    } catch (err) {
      const parsed = parseApiError(err, 'No se pudo crear el cuaderno de campaña.');
      setFieldErrors(parsed.fieldErrors);
      setToast({
        type: 'error',
        message: parsed.message,
      });
    } finally {
      setSubmittingCreate(false);
    }
  }

  function toggleMenu(campaignId) {
    setOpenMenuId((prev) => (prev === campaignId ? null : campaignId));
  }

  function startEditingCampaign(campana) {
    setOpenMenuId(null);
    setDeletingCampaignId(null);
    setEditingCampaignId(campana.id);
    setEditFormData(buildEditCampaignForm(campana));
    setEditFieldErrors({});
    setToast(null);
  }

  function cancelEditingCampaign() {
    setEditingCampaignId(null);
    setEditFormData(null);
    setEditFieldErrors({});
  }

  function handleEditChange(event) {
    const { name, type, value, checked } = event.target;
    const nextValue = type === 'checkbox' ? checked : value;

    setEditFormData((prev) => ({ ...prev, [name]: nextValue }));

    if (editFieldErrors[name]) {
      setEditFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  }

  async function handleUpdateCampaign(event, campaignId) {
    event.preventDefault();
    if (!editFormData) return;

    setSubmittingEdit(true);
    setEditFieldErrors({});
    setToast(null);

    const trimmedName = editFormData.nombre.trim();
    const trimmedSystem = editFormData.sistemaJuego.trim();
    const trimmedDescription = editFormData.descripcion.trim();

    const payload = {
      nombre: trimmedName,
      sistemaJuego: trimmedSystem || 'D&D 5.5',
      ...(editFormData.fechaInicio && { fechaInicio: editFormData.fechaInicio }),
      descripcion: trimmedDescription === '' ? null : trimmedDescription,
      esPublico: Boolean(editFormData.esPublico),
    };

    try {
      const response = await apiClient.patch(`/campanas/${campaignId}`, payload);
      const updatedCampaign = response.data?.data ?? response.data;

      setCampaigns((prev) =>
        prev.map((item) =>
          item.id === campaignId
            ? updatedCampaign && typeof updatedCampaign === 'object'
              ? { ...item, ...updatedCampaign }
              : { ...item, ...payload }
            : item
        )
      );

      cancelEditingCampaign();
      setToast({
        type: 'success',
        message: response.data?.message || 'Cuaderno actualizado con éxito.',
      });
    } catch (err) {
      const parsed = parseApiError(err, 'No se pudo actualizar la campaña.');
      setEditFieldErrors(parsed.fieldErrors);
      setToast({
        type: 'error',
        message: parsed.message,
      });
    } finally {
      setSubmittingEdit(false);
    }
  }

  function requestDeleteCampaign(campaignId) {
    setOpenMenuId(null);
    cancelEditingCampaign();
    setDeletingCampaignId(campaignId);
    setToast(null);
  }

  function cancelDeleteCampaign() {
    setDeletingCampaignId(null);
  }

  async function handleConfirmDeleteCampaign(campaignId) {
    setSubmittingDeleteId(campaignId);
    setToast(null);

    try {
      const response = await apiClient.delete(`/campanas/${campaignId}`);

      setCampaigns((prev) => prev.filter((item) => item.id !== campaignId));
      setDeletingCampaignId(null);
      setToast({
        type: 'success',
        message: response.data?.message || 'Cuaderno eliminado con éxito.',
      });
    } catch (err) {
      const parsed = parseApiError(err, 'No se pudo eliminar la campaña.');
      setToast({
        type: 'error',
        message: parsed.message,
      });
    } finally {
      setSubmittingDeleteId(null);
    }
  }

  const isBusy =
    loading ||
    submittingCreate ||
    submittingEdit ||
    submittingDeleteId !== null;

  return (
    <main className="campaigns-page">
      <StatusToast toast={toast} onClose={() => setToast(null)} />

      <header className="page-header">
        <div>
          <p className="eyebrow">Cuadernos de Campaña · Mesas de Juego</p>
          <h1>Cuadernos de Campaña</h1>
          <p className="subtitle">
            Organiza tus cuadernos personales por categorías, consulta el diario de sesiones y registra nuevas partidas.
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
              Nuevo cuaderno
            </button>
          )}
          <button type="button" onClick={fetchCampaigns} disabled={isBusy}>
            {loading ? 'Cargando...' : 'Recargar'}
          </button>
        </div>
      </header>

      {/* Formulario desplegable bajo demanda para crear un nuevo cuaderno de campaña */}
      {showCreateForm && (
        <section className="campaign-form-section" aria-labelledby="new-campaign-heading">
          <div className="editorial-card-header">
            <h2 id="new-campaign-heading">Nuevo cuaderno de campaña</h2>
            <button type="button" onClick={closeCreateForm} disabled={submittingCreate}>
              Cancelar
            </button>
          </div>

          <form onSubmit={handleCreateCampaign} noValidate>
            <div className="form-group">
              <label htmlFor="campana-nombre">Nombre de la campaña o cuaderno</label>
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
                {submittingCreate ? 'Creando cuaderno...' : 'Guardar cuaderno'}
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
        emptyMessage="No tienes cuadernos de campaña creados todavía."
      >
        <ul className="campaigns-list">
          {campaigns.map((campana) => {
            const mesaRole = resolveMesaRole(campana, user);
            const isMenuOpen = openMenuId === campana.id;
            const isEditingThis = editingCampaignId === campana.id && editFormData;
            const isConfirmingDelete = deletingCampaignId === campana.id;
            const isDeletingThis = submittingDeleteId === campana.id;

            return (
              <li key={campana.id} className="campaign-card">
                <div className="editorial-card-header">
                  <h2>{campana.nombre}</h2>

                  <div className="card-header-right">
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

                    {/* Menú desplegable de tres puntos para acciones secundarias */}
                    <div className="more-menu-container">
                      <button
                        type="button"
                        className="more-menu-trigger"
                        aria-label="Más opciones..."
                        aria-expanded={isMenuOpen}
                        aria-haspopup="menu"
                        onClick={() => toggleMenu(campana.id)}
                        disabled={isBusy}
                      >
                        ⋮
                      </button>

                      {isMenuOpen && (
                        <div className="more-menu-popover" role="menu">
                          <button
                            type="button"
                            role="menuitem"
                            className="more-menu-item"
                            onClick={() => startEditingCampaign(campana)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            className="more-menu-item more-menu-item--danger"
                            onClick={() => requestDeleteCampaign(campana.id)}
                          >
                            Eliminar
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {campana.descripcion && <p>{campana.descripcion}</p>}

                {/* Segunda confirmación antes de eliminar definitivamente */}
                {isConfirmingDelete && (
                  <div className="delete-confirm-box" role="alert">
                    <p className="delete-confirm-text">
                      ¿Seguro que quieres eliminar <strong>{campana.nombre}</strong>? Esta acción eliminará sus sesiones asociadas y no se puede deshacer.
                    </p>
                    <div className="session-edit-actions">
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => handleConfirmDeleteCampaign(campana.id)}
                        disabled={isDeletingThis}
                      >
                        {isDeletingThis ? 'Eliminando...' : 'Sí, eliminar'}
                      </button>
                      <button
                        type="button"
                        onClick={cancelDeleteCampaign}
                        disabled={isDeletingThis}
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}

                {/* Formulario de edición inline/desplegable de la campaña */}
                {isEditingThis ? (
                  <form
                    onSubmit={(e) => handleUpdateCampaign(e, campana.id)}
                    noValidate
                    className="campaign-edit-form"
                  >
                    <h3>Editar cuaderno</h3>

                    <div className="form-group">
                      <label htmlFor={`edit-campana-nombre-${campana.id}`}>
                        Nombre de la campaña o cuaderno
                      </label>
                      <input
                        id={`edit-campana-nombre-${campana.id}`}
                        name="nombre"
                        type="text"
                        maxLength={100}
                        required
                        value={editFormData.nombre}
                        onChange={handleEditChange}
                        disabled={submittingEdit}
                      />
                      {editFieldErrors.nombre && (
                        <p role="alert" className="field-error">
                          {editFieldErrors.nombre}
                        </p>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor={`edit-campana-sistema-${campana.id}`}>
                        Sistema de juego
                      </label>
                      <input
                        id={`edit-campana-sistema-${campana.id}`}
                        name="sistemaJuego"
                        type="text"
                        maxLength={50}
                        value={editFormData.sistemaJuego}
                        onChange={handleEditChange}
                        disabled={submittingEdit}
                      />
                      {editFieldErrors.sistemaJuego && (
                        <p role="alert" className="field-error">
                          {editFieldErrors.sistemaJuego}
                        </p>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor={`edit-campana-fecha-${campana.id}`}>
                        Fecha de inicio
                      </label>
                      <input
                        id={`edit-campana-fecha-${campana.id}`}
                        name="fechaInicio"
                        type="date"
                        value={editFormData.fechaInicio}
                        onChange={handleEditChange}
                        disabled={submittingEdit}
                      />
                      {editFieldErrors.fechaInicio && (
                        <p role="alert" className="field-error">
                          {editFieldErrors.fechaInicio}
                        </p>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor={`edit-campana-descripcion-${campana.id}`}>
                        Descripción (opcional)
                      </label>
                      <textarea
                        id={`edit-campana-descripcion-${campana.id}`}
                        name="descripcion"
                        rows="3"
                        value={editFormData.descripcion}
                        onChange={handleEditChange}
                        disabled={submittingEdit}
                      />
                      {editFieldErrors.descripcion && (
                        <p role="alert" className="field-error">
                          {editFieldErrors.descripcion}
                        </p>
                      )}
                    </div>

                    <div className="form-group">
                      <label className="checkbox-label">
                        <input
                          name="esPublico"
                          type="checkbox"
                          checked={editFormData.esPublico}
                          onChange={handleEditChange}
                          disabled={submittingEdit}
                        />
                        <span>Visible en el catálogo público</span>
                      </label>
                    </div>

                    <div className="session-edit-actions">
                      <button type="submit" disabled={submittingEdit}>
                        {submittingEdit ? 'Guardando cambios...' : 'Guardar cambios'}
                      </button>
                      <button
                        type="button"
                        onClick={cancelEditingCampaign}
                        disabled={submittingEdit}
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                ) : (
                  /* Dos accesos diferenciados en formato botón: listado limpio vs alta de sesión */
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
                )}
              </li>
            );
          })}
        </ul>
      </AsyncStateView>
    </main>
  );
}

export default CampaignsPage;