// frontend/src/utils/apiErrors.js

/**
 * Extrae un mensaje legible y un diccionario de errores por campo (HTTP 422)
 * a partir de un error de Axios compatible con RFC 9457.
 */
export function parseApiError(error, fallbackMessage = 'Ha ocurrido un error inesperado.') {
  if (!error?.response) {
    return {
      status: 0,
      message: 'No se pudo conectar con el servidor. Comprueba tu conexión o si el backend está activo.',
      fieldErrors: {},
    };
  }

  const { status, data } = error.response;
  const fieldErrors = {};

  if (Array.isArray(data?.errors)) {
    for (const item of data.errors) {
      if (item?.field && item?.message) {
        fieldErrors[item.field] = item.message;
      }
    }
  }

  const message =
    data?.detail ||
    data?.message ||
    data?.title ||
    fallbackMessage;

  return {
    status,
    message,
    fieldErrors,
  };
}