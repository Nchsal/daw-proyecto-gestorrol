// frontend/src/pages/CampaignDetailPage.jsx
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { apiClient } from '../services/apiClient';
import { AsyncStateView } from '../components/AsyncStateView';
import { StatusToast } from '../components/StatusToast';
import { SessionAttendancePanel } from '../components/SessionAttendancePanel';
import { parseApiError } from '../utils/apiErrors';

// Normaliza la respuesta de sesiones para devolver siempre un array
function extractSessions(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.sesiones)) return payload.sesiones;
  return [];
}

// Formatea fechas ISO o Date a YYYY-MM-DD para mostrarlas y rellenar inputs tipo date
function formatDate(rawDate) {
  if (!rawDate) return '';
  return String(rawDate).slice(0, 10);
}

// Calcula el siguiente número correlativo a partir de las sesiones existentes
function getNextSessionNumber(sessions) {
  if (!Array.isArray(sessions) || sessions.length === 0) return 1;
  const maxNum = sessions.reduce((max, s) => {
    const num = Number(s?.numeroSesion);
    return Number.isFinite(num) && num > max ? num : max;
  }, 0);
  return maxNum + 1;
}

// Crea un estado inicial para el formulario de alta
function buildCreateForm(nextNumber = 1) {
  return {
    numeroSesion: String(nextNumber),
    fecha: '',
    resumen: '',
    eventosPrincipales: '',
  };
}

// Crea un estado inicial para editar una sesión existente
function buildEditForm(session) {
  return {
    numeroSesion: session?.numeroSesion != null ? String(session.numeroSesion) : '',
    fecha: formatDate(session?.fecha),
    resumen: session?.resumen ?? '',
    eventosPrincipales: session?.eventosPrincipales ?? '',
  };
}

export function CampaignDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCampaign = location.state?.campaign || null;

  // Estados de la campaña y el listado de sesiones
  const [campaign, setCampaign] = useState(initialCampaign);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Controla si el formulario de nueva sesión está desplegado (se abre si llega ?crear=true)
  const [showCreateForm, setShowCreateForm] = useState(
    () => searchParams.get('crear') === 'true'
  );

  // Estados del formulario de creación de sesión
  const [formData, setFormData] = useState(() => buildCreateForm(1));
  const [hasEditedSessionNumber, setHasEditedSessionNumber] = useState(false);
  const [createFieldErrors, setCreateFieldErrors] = useState({});
  const [submittingCreate, setSubmittingCreate] = useState(false);

  // Estados para editar una sesión existente
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [editFormData, setEditFormData] = useState(null);
  const [editFieldErrors, setEditFieldErrors] = useState({});
  const [submittingEdit, setSubmittingEdit] = useState(false);

  // Sesión seleccionada para consultar o editar su asistencia M:N
  const [attendanceSession, setAttendanceSession] = useState(null);

  // Notificación visual compartida (éxito o error)
  const [toast, setToast] = useState(null);

  // Sincroniza apertura si cambia el parámetro de consulta ?crear=true
  useEffect(() => {
    if (searchParams.get('crear') === 'true') {
      setShowCreateForm(true);
    }
  }, [searchParams]);

  // Cierra el formulario de alta y limpia el parámetro ?crear de la URL si existía
  function closeCreateForm() {
    setShowCreateForm(false);
    setCreateFieldErrors({});
    if (searchParams.has('crear')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('crear');
      setSearchParams(nextParams, { replace: true });
    }
  }

  // Abre el formulario de alta preparando el siguiente número de sesión
  function openCreateForm() {
    setShowCreateForm(true);
    setCreateFieldErrors({});
    setToast(null);
  }

  // Último número de sesión registrado en la campaña actual
  const lastSessionNumber = useMemo(() => {
    if (sessions.length === 0) return 0;
    return sessions.reduce((max, s) => {
      const num = Number(s?.numeroSesion);
      return Number.isFinite(num) && num > max ? num : max;
    }, 0);
  }, [sessions]);

  // Aviso si el número introducido en el alta es menor o igual al último existente
  const lowSessionNumberWarning = useMemo(() => {
    if (lastSessionNumber === 0) return '';
    const entered = Number(formData.numeroSesion);
    if (Number.isInteger(entered) && entered > 0 && entered <= lastSessionNumber) {
      return `Aviso: la última sesión registrada es la #${lastSessionNumber}. Lo habitual es usar al menos la #${lastSessionNumber + 1}.`;
    }
    return '';
  }, [formData.numeroSesion, lastSessionNumber]);

  // Carga en paralelo los datos de la campaña y sus sesiones
  const loadCampaignAndSessions = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [campaignRes, sessionsRes] = await Promise.all([
        apiClient.get(`/campanas/${id}`),
        apiClient.get(`/sesiones/campana/${id}`),
      ]);

      const campaignData = campaignRes.data?.data ?? campaignRes.data;
      const loadedSessions = extractSessions(sessionsRes.data);

      setCampaign(campaignData || null);
      setSessions(loadedSessions);

      if (!hasEditedSessionNumber) {
        setFormData((prev) => ({
          ...prev,
          numeroSesion: String(getNextSessionNumber(loadedSessions)),
        }));
      }
    } catch (err) {
      const parsed = parseApiError(
        err,
        'No se pudo cargar el detalle de la campaña o sus sesiones.'
      );
      setError(parsed.message);
      setSessions([]);
    } finally {
      setLoading(false);
    }
  }, [id, hasEditedSessionNumber]);

  useEffect(() => {
    loadCampaignAndSessions();
  }, [loadCampaignAndSessions]);

  function handleCreateChange(event) {
    const { name, value } = event.target;
    if (name === 'numeroSesion') {
      setHasEditedSessionNumber(true);
    }

    setFormData((prev) => ({ ...prev, [name]: value }));

    if (createFieldErrors[name]) {
      setCreateFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  }

  async function handleCreateSession(event) {
    event.preventDefault();
    setSubmittingCreate(true);
    setCreateFieldErrors({});
    setToast(null);

    const payload = {
      numeroSesion: Number(formData.numeroSesion),
      fecha: formData.fecha,
      ...(formData.resumen.trim() !== '' && { resumen: formData.resumen.trim() }),
      ...(formData.eventosPrincipales.trim() !== '' && {
        eventosPrincipales: formData.eventosPrincipales.trim(),
      }),
    };

    try {
      const response = await apiClient.post(`/sesiones/campana/${id}`, payload);
      const createdSession = response.data?.data ?? response.data;

      let updatedList = sessions;
      if (createdSession) {
        updatedList = [...sessions, createdSession];
        setSessions(updatedList);
      } else {
        await loadCampaignAndSessions();
      }

      const nextNum = getNextSessionNumber(updatedList);
      setFormData(buildCreateForm(nextNum));
      setHasEditedSessionNumber(false);
      closeCreateForm();

      setToast({
        type: 'success',
        message: response.data?.message || 'Sesión creada con éxito.',
      });
    } catch (err) {
      const parsed = parseApiError(err, 'No se pudo crear la sesión.');
      setCreateFieldErrors(parsed.fieldErrors);
      setToast({
        type: 'error',
        message: parsed.message,
      });
    } finally {
      setSubmittingCreate(false);
    }
  }

  function startEditingSession(session) {
    setEditingSessionId(session.id);
    setEditFormData(buildEditForm(session));
    setEditFieldErrors({});
  }

  function cancelEditingSession() {
    setEditingSessionId(null);
    setEditFormData(null);
    setEditFieldErrors({});
  }

  function handleEditChange(event) {
    const { name, value } = event.target;
    setEditFormData((prev) => ({ ...prev, [name]: value }));

    if (editFieldErrors[name]) {
      setEditFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  }

  async function handleUpdateSession(event, sessionId) {
    event.preventDefault();
    if (!editFormData) return;

    setSubmittingEdit(true);
    setEditFieldErrors({});
    setToast(null);

    const payload = {
      numeroSesion: Number(editFormData.numeroSesion),
      fecha: editFormData.fecha,
      resumen: editFormData.resumen.trim() === '' ? null : editFormData.resumen.trim(),
      eventosPrincipales:
        editFormData.eventosPrincipales.trim() === ''
          ? null
          : editFormData.eventosPrincipales.trim(),
    };

    try {
      const response = await apiClient.patch(`/sesiones/${sessionId}`, payload);
      const updatedSession = response.data?.data ?? response.data;

      setSessions((prev) =>
        prev.map((item) =>
          item.id === sessionId ? (updatedSession ? { ...item, ...updatedSession } : item) : item
        )
      );

      cancelEditingSession();
      setToast({
        type: 'success',
        message: response.data?.message || 'Sesión actualizada con éxito.',
      });
    } catch (err) {
      const parsed = parseApiError(err, 'No se pudo actualizar la sesión.');
      setEditFieldErrors(parsed.fieldErrors);
      setToast({
        type: 'error',
        message: parsed.message,
      });
    } finally {
      setSubmittingEdit(false);
    }
  }

  const isBusy = loading || submittingCreate || submittingEdit;

  return (
    <main className="campaign-detail-page">
      <div className="page-nav">
        <Link to="/">← Volver a Cuadernos de Campaña</Link>
      </div>

      <StatusToast toast={toast} onClose={() => setToast(null)} />

      <header className="page-header">
        <div>
          <p className="eyebrow">Diario de Sesiones · Mesa de Juego</p>
          <h1>{campaign?.nombre || `Campaña #${id}`}</h1>
          {campaign?.sistemaJuego && (
            <p className="subtitle">Sistema: {campaign.sistemaJuego}</p>
          )}
          {campaign?.descripcion && <p>{campaign.descripcion}</p>}
        </div>

        <div className="card-actions">
          {!showCreateForm && (
            <button
              type="button"
              className="btn-accent"
              onClick={openCreateForm}
              disabled={isBusy}
            >
              Nueva sesión
            </button>
          )}
          <button type="button" onClick={loadCampaignAndSessions} disabled={isBusy}>
            Recargar
          </button>
        </div>
      </header>

      {/* Formulario bajo demanda: solo se despliega al pulsar "Nueva sesión" o entrar desde ?crear=true */}
      {showCreateForm && (
        <section className="session-form-section" aria-labelledby="new-session-heading">
          <div className="editorial-card-header">
            <h2 id="new-session-heading">Nueva sesión</h2>
            <button type="button" onClick={closeCreateForm} disabled={submittingCreate}>
              Cancelar
            </button>
          </div>

          <form onSubmit={handleCreateSession} noValidate>
            <div className="form-group">
              <label htmlFor="numeroSesion">Número de sesión</label>
              <input
                id="numeroSesion"
                name="numeroSesion"
                type="number"
                min="1"
                required
                value={formData.numeroSesion}
                onChange={handleCreateChange}
                disabled={submittingCreate}
              />
              {lowSessionNumberWarning && <p role="status">{lowSessionNumberWarning}</p>}
              {createFieldErrors.numeroSesion && (
                <p role="alert" className="field-error">
                  {createFieldErrors.numeroSesion}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="fecha">Fecha</label>
              <input
                id="fecha"
                name="fecha"
                type="date"
                required
                value={formData.fecha}
                onChange={handleCreateChange}
                disabled={submittingCreate}
              />
              {createFieldErrors.fecha && (
                <p role="alert" className="field-error">
                  {createFieldErrors.fecha}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="resumen">Resumen (opcional)</label>
              <textarea
                id="resumen"
                name="resumen"
                rows="3"
                value={formData.resumen}
                onChange={handleCreateChange}
                disabled={submittingCreate}
              />
              {createFieldErrors.resumen && (
                <p role="alert" className="field-error">
                  {createFieldErrors.resumen}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="eventosPrincipales">Eventos principales (opcional)</label>
              <textarea
                id="eventosPrincipales"
                name="eventosPrincipales"
                rows="2"
                value={formData.eventosPrincipales}
                onChange={handleCreateChange}
                disabled={submittingCreate}
              />
              {createFieldErrors.eventosPrincipales && (
                <p role="alert" className="field-error">
                  {createFieldErrors.eventosPrincipales}
                </p>
              )}
            </div>

            <div className="session-edit-actions">
              <button type="submit" disabled={submittingCreate}>
                {submittingCreate ? 'Guardando sesión...' : 'Guardar sesión'}
              </button>
              <button type="button" onClick={closeCreateForm} disabled={submittingCreate}>
                Cancelar
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="sessions-list-section" aria-labelledby="sessions-heading">
        <h2 id="sessions-heading">Sesiones registradas ({sessions.length})</h2>

        <AsyncStateView
          loading={loading}
          error={error}
          isEmpty={!loading && !error && sessions.length === 0}
          onRetry={loadCampaignAndSessions}
          loadingMessage="Cargando sesiones..."
          emptyMessage="Esta campaña aún no tiene sesiones registradas."
        >
          <ul className="sessions-list">
            {sessions.map((sesion) => {
              const isEditingThis = editingSessionId === sesion.id && editFormData;
              const isAttendanceOpen = attendanceSession?.id === sesion.id;

              return (
                <li key={sesion.id} className="session-card">
                  {isEditingThis ? (
                    <form
                      onSubmit={(e) => handleUpdateSession(e, sesion.id)}
                      noValidate
                      className="session-edit-form"
                    >
                      <h3>Editando sesión #{sesion.numeroSesion}</h3>

                      <div className="form-group">
                        <label htmlFor={`edit-numero-${sesion.id}`}>Número de sesión</label>
                        <input
                          id={`edit-numero-${sesion.id}`}
                          name="numeroSesion"
                          type="number"
                          min="1"
                          required
                          value={editFormData.numeroSesion}
                          onChange={handleEditChange}
                          disabled={submittingEdit}
                        />
                        {editFieldErrors.numeroSesion && (
                          <p role="alert" className="field-error">
                            {editFieldErrors.numeroSesion}
                          </p>
                        )}
                      </div>

                      <div className="form-group">
                        <label htmlFor={`edit-fecha-${sesion.id}`}>Fecha</label>
                        <input
                          id={`edit-fecha-${sesion.id}`}
                          name="fecha"
                          type="date"
                          required
                          value={editFormData.fecha}
                          onChange={handleEditChange}
                          disabled={submittingEdit}
                        />
                        {editFieldErrors.fecha && (
                          <p role="alert" className="field-error">
                            {editFieldErrors.fecha}
                          </p>
                        )}
                      </div>

                      <div className="form-group">
                        <label htmlFor={`edit-resumen-${sesion.id}`}>Resumen</label>
                        <textarea
                          id={`edit-resumen-${sesion.id}`}
                          name="resumen"
                          rows="3"
                          value={editFormData.resumen}
                          onChange={handleEditChange}
                          disabled={submittingEdit}
                        />
                        {editFieldErrors.resumen && (
                          <p role="alert" className="field-error">
                            {editFieldErrors.resumen}
                          </p>
                        )}
                      </div>

                      <div className="form-group">
                        <label htmlFor={`edit-eventos-${sesion.id}`}>
                          Eventos principales
                        </label>
                        <textarea
                          id={`edit-eventos-${sesion.id}`}
                          name="eventosPrincipales"
                          rows="2"
                          value={editFormData.eventosPrincipales}
                          onChange={handleEditChange}
                          disabled={submittingEdit}
                        />
                        {editFieldErrors.eventosPrincipales && (
                          <p role="alert" className="field-error">
                            {editFieldErrors.eventosPrincipales}
                          </p>
                        )}
                      </div>

                      <div className="session-edit-actions">
                        <button type="submit" disabled={submittingEdit}>
                          {submittingEdit ? 'Guardando cambios...' : 'Guardar cambios'}
                        </button>
                        <button
                          type="button"
                          onClick={cancelEditingSession}
                          disabled={submittingEdit}
                        >
                          Cancelar
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <h3>
                        Sesión #{sesion.numeroSesion}
                        {sesion.fecha ? ` — ${formatDate(sesion.fecha)}` : ''}
                      </h3>
                      {sesion.resumen && <p>{sesion.resumen}</p>}
                      {sesion.eventosPrincipales && (
                        <p>
                          <strong>Eventos principales:</strong> {sesion.eventosPrincipales}
                        </p>
                      )}
                      <div className="session-actions">
                        <button
                          type="button"
                          onClick={() => startEditingSession(sesion)}
                          disabled={submittingCreate || submittingEdit}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setAttendanceSession((prev) =>
                              prev?.id === sesion.id ? null : sesion
                            )
                          }
                          disabled={submittingCreate || submittingEdit}
                        >
                          {isAttendanceOpen ? 'Ocultar asistencia' : 'Asistencia'}
                        </button>
                      </div>

                      {isAttendanceOpen && (
                        <SessionAttendancePanel
                          session={sesion}
                          onClose={() => setAttendanceSession(null)}
                        />
                      )}
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </AsyncStateView>
      </section>
    </main>
  );
}

export default CampaignDetailPage;