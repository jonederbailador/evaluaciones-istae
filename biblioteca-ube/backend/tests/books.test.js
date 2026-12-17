const test = require('node:test');
const assert = require('node:assert/strict');
const escapeLike = require('../src/utils/escapeLike');
const { signToken } = require('../src/utils/token');
const { withServer, silenceErrors } = require('./helpers');

const sampleBook = { id: 1, title: 'Clean Code', author: 'Martin', subject: 'Ingeniería', isbn: '1', year: 2008, publisher: 'PH', stock: 2 };
const librarianHeader = { Authorization: `Bearer ${signToken({ id: 2, role: 'Bibliotecario', name: 'Lucía' })}`, 'Content-Type': 'application/json' };
const studentHeader = { Authorization: `Bearer ${signToken({ id: 1, role: 'Alumno', name: 'Juan' })}`, 'Content-Type': 'application/json' };

test('GET /api/libros?q= devuelve resultados del modelo', async () => {
  let received;
  const bookModel = { searchBooks: async (args) => { received = args; return [sampleBook]; } };
  await withServer({ bookModel }, async (base) => {
    const res = await fetch(`${base}/api/libros?q=%20clean%20`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { total: 1, data: [sampleBook] });
    assert.equal(received.searchText, 'clean');
    assert.equal(received.limit, 20);
  });
});

test('limit se acota a 50 y offset inválido pasa a 0', async () => {
  let received;
  const bookModel = { searchBooks: async (args) => { received = args; return []; } };
  await withServer({ bookModel }, async (base) => {
    await fetch(`${base}/api/libros?limit=9999&offset=-5`);
    assert.equal(received.limit, 50);
    assert.equal(received.offset, 0);
  });
});

test('si el modelo falla responde 500 sin filtrar detalles', async () => {
  const restore = silenceErrors();
  const bookModel = { searchBooks: async () => { throw new Error('db caída'); } };
  await withServer({ bookModel }, async (base) => {
    const res = await fetch(`${base}/api/libros?q=x`);
    assert.equal(res.status, 500);
    assert.equal((await res.json()).error, 'Error interno del servidor');
  });
  restore();
});

test('GET /api/libros/:id valida id y devuelve 404 si no existe', async () => {
  const bookModel = { findBookById: async (id) => (id === 1 ? sampleBook : null) };
  await withServer({ bookModel }, async (base) => {
    assert.equal((await fetch(`${base}/api/libros/abc`)).status, 400);
    assert.equal((await fetch(`${base}/api/libros/99`)).status, 404);
    assert.equal((await fetch(`${base}/api/libros/1`)).status, 200);
  });
});

test('POST /api/libros exige bibliotecario y valida datos', async () => {
  const bookModel = { isbnExists: async (isbn) => isbn === '9780000000001', createBook: async (b) => ({ id: 9, ...b }) };
  const body = { title: 'T', author: 'A', publisher: 'P', subject: 'S', isbn: '9780000000002', year: 2020, stock: 1 };
  await withServer({ bookModel }, async (base) => {
    const post = (headers, data) => fetch(`${base}/api/libros`, { method: 'POST', headers, body: JSON.stringify(data) });
    assert.equal((await post({ 'Content-Type': 'application/json' }, body)).status, 401);
    assert.equal((await post(studentHeader, body)).status, 403);
    assert.equal((await post(librarianHeader, { ...body, isbn: 'x' })).status, 400);
    assert.equal((await post(librarianHeader, { ...body, isbn: '9780000000001' })).status, 409);
    assert.equal((await post(librarianHeader, body)).status, 201);
  });
});

test('escapeLike neutraliza comodines', () => {
  assert.equal(escapeLike('100%_a\\b'), '100\\%\\_a\\\\b');
});
