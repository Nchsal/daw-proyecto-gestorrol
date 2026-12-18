// backend/src/middlewares/errorHandler.js

const errorHandler = (err, req, res, next) => {
  // Log interno para depuración en consola / logs de Render (no se envía al cliente)
  console.error(err);

  const status = err.status || 500;
  const isProduction = process.env.NODE_ENV === "production";
  const title =
    err.title || (status === 500 ? "Error Interno del Servidor" : "Error en la Petición");

  // En producción, ocultamos detalles internos (Prisma, SQL, hosts, etc.) en errores 500+
  const detail =
    status >= 500 && isProduction
      ? "Ocurrió un error inesperado en el servidor."
      : err.message || "Ocurrió un error inesperado en el servidor.";

  // Estructura oficial RFC 9457 (API Problem Details)
  const problemDetails = {
    type: err.type || `https://api.cifpaviles.es/errors/v1/${status}`,
    title,
    status,
    detail,
    instance: req.originalUrl,
    timestamp: new Date().toISOString(),
    errors: err.errors || [] // Para errores de validación por campos (ej. Zod)
  };

  res.status(status).json(problemDetails);
};

export default errorHandler;