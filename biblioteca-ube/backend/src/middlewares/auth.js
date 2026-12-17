const AppError = require('../utils/AppError');
const { verifyToken } = require('../utils/token');

/** Exige un token JWT válido en `Authorization: Bearer <token>`. */
function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new AppError('Debes iniciar sesión', 401));
  try {
    const { id, role, name } = verifyToken(token);
    req.user = { id, role, name };
    return next();
  } catch {
    return next(new AppError('Sesión inválida o expirada', 401));
  }
}

const requireRole = (role) => (req, res, next) =>
  req.user.role === role ? next() : next(new AppError('No tienes permiso para esta acción', 403));

module.exports = { authenticate, requireRole };
