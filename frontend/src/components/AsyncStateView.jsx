// frontend/src/components/AsyncStateView.jsx

/**
 * Gestiona de forma uniforme los 3 estados asíncronos (cargando, error, vacío)
 * antes de renderizar el contenido principal (`children`).
 */
export function AsyncStateView({
  loading,
  error,
  isEmpty,
  onRetry,
  loadingMessage = 'Cargando datos...',
  emptyMessage = 'No hay elementos disponibles todavía.',
  children,
}) {
  // 1. Estado de carga
  if (loading) {
    return (
      <div role="status" aria-live="polite" className="state-box state-loading">
        <p>{loadingMessage}</p>
      </div>
    );
  }

  // 2. Estado de error
  if (error) {
    return (
      <div role="alert" className="state-box state-error">
        <p>{error}</p>
        {onRetry && (
          <button type="button" onClick={onRetry}>
            Reintentar
          </button>
        )}
      </div>
    );
  }

  // 3. Estado vacío (petición correcta pero sin resultados)
  if (isEmpty) {
    return (
      <div className="state-box state-empty">
        <p>{emptyMessage}</p>
      </div>
    );
  }

  // 4. Datos listos para mostrar
  return children;
}

export default AsyncStateView;