const test = require('node:test');
const assert = require('node:assert/strict');
const { signToken } = require('../src/utils/token');
const { withServer } = require('./helpers');

const auth = (id, role) => ({ Authorization: `Bearer ${signToken({ id, role, name: 'x' })}`, 'Content-Type': 'application/json' });
const tomorrow = () => new Date(Date.now() + 86400000).toISOString().slice(0, 10);

test('alumno ve solo sus reservas; bibliotecario todas', async () => {
  const calls = [];
  const loanModel = { listLoans: async (args) => { calls.push(args); return []; } };
  await withServer({ loanModel }, async (base) => {
    await fetch(`${base}/api/reservas`, { headers: auth(1, 'Alumno') });
    await fetch(`${base}/api/reservas`, { headers: auth(2, 'Bibliotecario') });
    assert.deepEqual(calls, [{ userId: 1 }, { userId: null }]);
    assert.equal((await fetch(`${base}/api/reservas`)).status, 401);
  });
});

test('crear reserva valida fecha y libro; usa el usuario del token', async () => {
  let received;
  const loanModel = { createLoan: async (args) => { received = args; return { id: 5, status: 'Reservado' }; } };
  await withServer({ loanModel }, async (base) => {
    const post = (body) => fetch(`${base}/api/reservas`, { method: 'POST', headers: auth(1, 'Alumno'), body: JSON.stringify(body) });
    assert.equal((await post({ bookId: 'x', pickupDate: tomorrow() })).status, 400);
    assert.equal((await post({ bookId: 3, pickupDate: '2000-01-01' })).status, 400);
    const res = await post({ bookId: 3, pickupDate: tomorrow(), place: 'Lugar falso', userId: 99 });
    assert.equal(res.status, 201);
    assert.equal(received.userId, 1);
    assert.equal(received.place, 'Biblioteca central');
  });
});

test('prestar y devolver son solo para bibliotecario', async () => {
  const loanModel = { markAsLent: async () => ({ status: 'Prestado' }), markAsReturned: async () => ({ status: 'Devuelto' }) };
  await withServer({ loanModel }, async (base) => {
    const patch = (path, headers) => fetch(`${base}/api/reservas/${path}`, { method: 'PATCH', headers });
    assert.equal((await patch('1/prestar', auth(1, 'Alumno'))).status, 403);
    assert.equal((await patch('1/prestar', auth(2, 'Bibliotecario'))).status, 200);
    assert.equal((await patch('1/devolver', auth(2, 'Bibliotecario'))).status, 200);
  });
});
