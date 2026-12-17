const bcrypt = require('bcryptjs');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/token');

function toPublicUser(user) {
  return { id: user.id, firstName: user.firstName, lastName: user.lastName, email: user.email, role: user.role };
}

function createAuthController({ userModel }) {
  const login = asyncHandler(async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!email || !password) throw new AppError('Correo y clave son obligatorios', 400);

    const user = await userModel.findUserByEmail(email);
    const isValid = user && (await bcrypt.compare(password, user.passwordHash));
    if (!isValid) throw new AppError('Correo o clave incorrectos', 401);

    const token = signToken({ id: user.id, role: user.role, name: user.firstName });
    res.json({ token, user: toPublicUser(user) });
  });

  return { login };
}

module.exports = createAuthController;
