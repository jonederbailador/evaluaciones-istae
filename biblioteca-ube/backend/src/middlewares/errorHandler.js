const { nodeEnv } = require('../config/env');

function notFoundHandler(req, res) {
  res.status(404).json({ error: 'Ruta no encontrada' });
}

// Errores esperados (AppError) se devuelven tal cual; los demás son 500 sin detalles internos.
// eslint-disable-next-line no-unused-vars
function errorHandler(error, req, res, next) {
  if (error.expose) return res.status(error.status).json({ error: error.message });
  console.error('[ERROR]', error);
  res.status(500).json({
    error: 'Error interno del servidor',
    ...(nodeEnv === 'development' && { detail: error.message }),
  });
}

module.exports = { notFoundHandler, errorHandler };
