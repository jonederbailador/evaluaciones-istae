// Cliente de la API REST (mismo origen: el backend sirve este frontend).
const Api = (() => {
  const BASE = '/api';
  const SESSION_KEY = 'ube_session';

  const readSession = () => { try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch { return null; } };
  const writeSession = (session) => { try { session ? localStorage.setItem(SESSION_KEY, JSON.stringify(session)) : localStorage.removeItem(SESSION_KEY); } catch {} };

  async function request(path, { method = 'GET', body } = {}) {
    const session = readSession();
    const headers = { 'Content-Type': 'application/json' };
    if (session) headers.Authorization = `Bearer ${session.token}`;
    let response;
    try {
      response = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    } catch {
      throw new Error('No se pudo conectar con el servidor');
    }
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(payload.error || 'Error inesperado');
      error.status = response.status;
      throw error;
    }
    return payload;
  }

  return {
    getSession: readSession,
    logout: () => writeSession(null),
    async login(email, password) {
      const session = await request('/auth/login', { method: 'POST', body: { email, password } });
      writeSession(session);
      return session.user;
    },
    searchBooks: (text = '') => request(`/libros?limit=50&q=${encodeURIComponent(text)}`).then((r) => r.data),
    createBook: (book) => request('/libros', { method: 'POST', body: book }).then((r) => r.data),
    getLoans: () => request('/reservas').then((r) => r.data),
    createLoan: (loan) => request('/reservas', { method: 'POST', body: loan }).then((r) => r.data),
    cancelLoan: (id) => request(`/reservas/${id}/cancelar`, { method: 'PATCH' }),
    lendLoan: (id) => request(`/reservas/${id}/prestar`, { method: 'PATCH' }),
    returnLoan: (id) => request(`/reservas/${id}/devolver`, { method: 'PATCH' }),
  };
})();
