// frontend/src/components/StatusToast.jsx
import { useEffect } from 'react';

export function StatusToast({ toast, onClose, duration = 4000 }) {
  useEffect(() => {
    if (!toast?.message || !duration) return undefined;

    const timer = setTimeout(() => {
      onClose?.();
    }, duration);

    return () => clearTimeout(timer);
  }, [toast, onClose, duration]);

  if (!toast?.message) return null;

  const isError = toast.type === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live="polite"
      className={`status-toast ${isError ? 'status-toast--error' : 'status-toast--success'}`}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.75rem',
        padding: '0.75rem 1rem',
        marginBottom: '1rem',
        borderRadius: '8px',
        border: `1px solid ${isError ? '#f87171' : '#34d399'}`,
        backgroundColor: isError ? '#fef2f2' : '#ecfdf5',
        color: isError ? '#991b1b' : '#065f46',
      }}
    >
      <span>{toast.message}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar notificación"
        style={{
          background: 'transparent',
          border: 'none',
          color: 'inherit',
          fontWeight: 'bold',
          cursor: 'pointer',
          padding: '0.25rem 0.5rem',
        }}
      >
        ×
      </button>
    </div>
  );
}