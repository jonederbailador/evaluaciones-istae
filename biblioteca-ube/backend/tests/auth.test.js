const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const { withServer } = require('./helpers');

test('login correcto devuelve token y usuario sin hash', async () => {
  const passwordHash = await bcrypt.hash('1234', 4);
  const userModel = { findUserByEmail: async (email) => (email === 'a@ube.edu.ec'
    ? { id: 1, firstName: 'Juan', lastName: 'Pérez', email, passwordHash, role: 'Alumno' } : null) };
  await withServer({ userModel }, async (base) => {
    const login = (body) => fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const ok = await login({ email: ' A@ube.edu.ec ', password: '1234' });
    const payload = await ok.json();
    assert.equal(ok.status, 200);
    assert.ok(payload.token);
    assert.equal(payload.user.passwordHash, undefined);
    assert.equal((await login({ email: 'a@ube.edu.ec', password: 'mala' })).status, 401);
    assert.equal((await login({ email: 'otro@ube.edu.ec', password: '1234' })).status, 401);
    assert.equal((await login({})).status, 400);
  });
});
