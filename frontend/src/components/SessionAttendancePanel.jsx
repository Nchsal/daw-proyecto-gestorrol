// frontend/src/components/SessionAttendancePanel.jsx
import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '../services/apiClient';
import { AsyncStateView } from './AsyncStateView';
import { StatusToast } from './StatusToast';
import { parseApiError } from '../utils/apiErrors';

// Normaliza la respuesta de asistencia a un array limpio con booleano `presente`
function extractAttendanceList(payload) {
  const rawList = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : [];

  return rawList.map((item) => ({
    personajeId: Number(item.personajeId),
    nombrePj: item.nombrePj ?? `Personaje #${item.personajeId}`,
    nombreJugador: item.nombreJugador ?? '',
    clase: item.clase ?? '',
    nivel: item.nivel ?? '',
    presente: Boolean(item.presente),
  }));
}

export function SessionAttendancePanel({ session, onClose }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  // Carga los personajes de la campaña y su asistencia en la sesión seleccionada
  const loadAttendance = useCallback(async () => {
    if (!session?.id) return;
    setLoading(true);
    setError('');

    try {
      const response = await apiClient.get(`/sesiones/${session.id}/asistencia`);
      setItems(extractAttendanceList(response.data));
    } catch (err) {
      const parsed = parseApiError(
        err,
        'No se pudo cargar la asistencia de esta sesión.'
      );
      setError(parsed.message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [session?.id]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  // Alterna el estado `presente` del personaje en el estado local
  function togglePresente(personajeId) {
    setItems((prev) =>
      prev.map((pj) =>
        pj.personajeId === personajeId ? { ...pj, presente: !pj.presente } : pj
      )
    );
  }

  // Guarda toda la asistencia de la sesión en una única operación PUT atómica
  async function handleSaveAttendance(event) {
    event.preventDefault();
    if (!session?.id) return;

    setSaving(true);
    setToast(null);

    const payload = {
      asistencias: items.map((pj) => ({
        personajeId: pj.personajeId,
        presente: Boolean(pj.presente),
      })),
    };

    try {
      const response = await apiClient.put(`/sesiones/${session.id}/asistencia`, payload);
      const updatedList = extractAttendanceList(response.data);
      if (updatedList.length > 0) {
        setItems(updatedList);
      }

      setToast({
        type: 'success',
        message: response.data?.message || 'Asistencia guardada con éxito.',
      });
    } catch (err) {
      const parsed = parseApiError(err, 'No se pudo guardar la asistencia.');
      setToast({
        type: 'error',
        message: parsed.message,
      });
    } finally {
      setSaving(false);
    }
  }

  if (!session) return null;

  return (
    <section className="attendance-panel" aria-labelledby="attendance-panel-heading">
      <header className="attendance-header">
        <h3 id="attendance-panel-heading">
          Asistencia — Sesión #{session.numeroSesion}
        </h3>
        <button type="button" onClick={onClose} disabled={saving}>
          Cerrar panel
        </button>
      </header>

      <StatusToast toast={toast} onClose={() => setToast(null)} />

      <AsyncStateView
        loading={loading}
        error={error}
        isEmpty={!loading && !error && items.length === 0}
        onRetry={loadAttendance}
        loadingMessage="Cargando personajes y asistencia..."
        emptyMessage="Esta campaña no tiene personajes registrados todavía."
      >
        <form onSubmit={handleSaveAttendance}>
          <ul className="attendance-list">
            {items.map((pj) => (
              <li key={pj.personajeId} className="attendance-item">
                <label>
                  <input
                    type="checkbox"
                    checked={pj.presente}
                    onChange={() => togglePresente(pj.personajeId)}
                    disabled={saving}
                  />
                  <strong>{pj.nombrePj}</strong>
                  {pj.nombreJugador && ` (${pj.nombreJugador})`}
                  {(pj.clase || pj.nivel) &&
                    ` — ${[pj.clase, pj.nivel ? `Nv. ${pj.nivel}` : '']
                      .filter(Boolean)
                      .join(' · ')}`}
                </label>
              </li>
            ))}
          </ul>

          <button type="submit" disabled={saving}>
            {saving ? 'Guardando asistencia...' : 'Guardar asistencia'}
          </button>
        </form>
      </AsyncStateView>
    </section>
  );
}

export default SessionAttendancePanel;