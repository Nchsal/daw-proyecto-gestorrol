// frontend/src/pages/CampaignDetailPage.jsx
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { apiClient } from '../services/apiClient';
import { AsyncStateView } from '../components/AsyncStateView';
import { StatusToast } from '../components/StatusToast';
import { parseApiError } from '../utils/apiErrors';

// Valores iniciales limpios para resetear el formulario tras crear una sesión
const INITIAL_FORM = {
  numeroSesion: '',
  fecha: '',
  resumen: '',
  eventosPrincipales: '',
};

// Normaliza la respuesta de sesiones por si viene como array directo o dentro de `data` / `sesiones`
function extractSessions(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.sesiones)) return payload.sesiones;
  return [];
}

// Formatea fechas ISO o Date a YYYY-MM-DD para mostrarlas limpias en pantalla
function formatDate(rawDate) {
  if (!rawDate) return '';
  return String(rawDate).slice(0, 10);
}

export function CampaignDetailPage() {
  // Obtenemos el ID de campaña desde la URL (/campanas/:id)
  const { id } = useParams();
  // Recuperamos la campaña pasada desde CampaignsPage (si venimos navegando desde allí)
  const location = useLocation();
  const initialCampaign = location.state?.campaign || null;

  // Estados de datos de la campaña y de su historial de sesiones
  const [campaign, setCampaign] = useState(initialCampaign);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Estados del formulario de alta de sesión, errores por campo (422), envío y notificación toast
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  // Carga en paralelo el detalle de la campaña y las sesiones asociadas a ese campanaId
  const loadCampaignAndSessions = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [campaignRes, sessionsRes] = await Promise.all([
        apiClient.get(`/campanas/${id}`),
        apiClient.get(`/sesiones/campana/${id}`),
      ]);

      const campaignData = campaignRes.data?.data ?? campaignRes.data;
      setCampaign(campaignData || null);
      setSessions(extractSessions(sessionsRes.data));
    } catch (err) {
      // Traducimos errores de red o RFC 9457 (400, 403, 404, 500) a un mensaje comprensible
      const parsed = parseApiError(
        err,
        'No se pudo cargar el detalle de la campaña o sus sesiones.'
      );
      setError(parsed.message);
      setSessions([]);
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Lanza la carga inicial cuando cambia el parámetro `id` de la ruta
  useEffect(() => {
    loadCampaignAndSessions();
  }, [loadCampaignAndSessions]);

  // Actualiza el campo correspondiente del formulario y limpia su error 422 si el usuario lo corrige
  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  }

  // Envía la nueva sesión a la API, actualiza el estado en caliente sin F5 y muestra el toast
  async function handleCreateSession(event) {
    event.preventDefault();
    setSubmitting(true);
    setFieldErrors({});
    setToast(null);

    // Construimos el payload respetando los tipos esperados por el backend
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

      // Añadimos la sesión creada al listado sin recargar toda la página
      if (createdSession) {
        setSessions((prev) => [...prev, createdSession]);
      } else {
        await loadCampaignAndSessions();
      }

      setFormData(INITIAL_FORM);
      setToast({
        type: 'success',
        message: response.data?.message || 'Sesión creada con éxito.',
      });
    } catch (err) {
      // Extrae errores por campo (422) si existen y muestra el aviso de error
      const parsed = parseApiError(err, 'No se pudo crear la sesión.');
      setFieldErrors(parsed.fieldErrors);
      setToast({
        type: 'error',
        message: parsed.message,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="campaign-detail-page">
      <div className="page-nav">
        <Link to="/">← Volver a campañas</Link>
      </div>

      {/* Notificación visual de éxito o error tras enviar el formulario */}
      <StatusToast toast={toast} onClose={() => setToast(null)} />

      <header className="page-header">
        <h1>{campaign?.nombre || `Campaña #${id}`}</h1>
        {campaign?.sistemaJuego && <p>Sistema: {campaign.sistemaJuego}</p>}
        {campaign?.descripcion && <p>{campaign.descripcion}</p>}
        <button type="button" onClick={loadCampaignAndSessions} disabled={loading || submitting}>
          Recargar sesiones
        </button>
      </header>

      {/* Formulario de alta de sesión */}
      <section className="session-form-section" aria-labelledby="new-session-heading">
        <h2 id="new-session-heading">Nueva sesión</h2>
        <form onSubmit={handleCreateSession} noValidate>
          <div>
            <label htmlFor="numeroSesion">Número de sesión</label>
            <input
              id="numeroSesion"
              name="numeroSesion"
              type="number"
              min="1"
              required
              value={formData.numeroSesion}
              onChange={handleChange}
              disabled={submitting}
            />
            {fieldErrors.numeroSesion && <p role="alert">{fieldErrors.numeroSesion}</p>}
          </div>

          <div>
            <label htmlFor="fecha">Fecha</label>
            <input
              id="fecha"
              name="fecha"
              type="date"
              required
              value={formData.fecha}
              onChange={handleChange}
              disabled={submitting}
            />
            {fieldErrors.fecha && <p role="alert">{fieldErrors.fecha}</p>}
          </div>

          <div>
            <label htmlFor="resumen">Resumen (opcional)</label>
            <textarea
              id="resumen"
              name="resumen"
              rows="3"
              value={formData.resumen}
              onChange={handleChange}
              disabled={submitting}
            />
            {fieldErrors.resumen && <p role="alert">{fieldErrors.resumen}</p>}
          </div>

          <div>
            <label htmlFor="eventosPrincipales">Eventos principales (opcional)</label>
            <textarea
              id="eventosPrincipales"
              name="eventosPrincipales"
              rows="2"
              value={formData.eventosPrincipales}
              onChange={handleChange}
              disabled={submitting}
            />
            {fieldErrors.eventosPrincipales && (
              <p role="alert">{fieldErrors.eventosPrincipales}</p>
            )}
          </div>

          {/* Bloqueamos el botón mientras se envía para prevenir dobles peticiones */}
          <button type="submit" disabled={submitting}>
            {submitting ? 'Guardando sesión...' : 'Crear sesión'}
          </button>
        </form>
      </section>

      {/* Listado de sesiones con sus estados de carga, error y vacío */}
      <section className="sessions-list-section" aria-labelledby="sessions-heading">
        <h2 id="sessions-heading">Sesiones registradas</h2>

        <AsyncStateView
          loading={loading}
          error={error}
          isEmpty={!loading && !error && sessions.length === 0}
          onRetry={loadCampaignAndSessions}
          loadingMessage="Cargando sesiones..."
          emptyMessage="Esta campaña aún no tiene sesiones registradas."
        >
          <ul className="sessions-list">
            {sessions.map((sesion) => (
              <li key={sesion.id} className="session-card">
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
              </li>
            ))}
          </ul>
        </AsyncStateView>
      </section>
    </section>
  );
}

export default CampaignDetailPage;