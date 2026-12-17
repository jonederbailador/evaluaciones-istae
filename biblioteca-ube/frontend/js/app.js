(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const ACTIVE = ['Reservado', 'Prestado', 'En espera'];
  const PALETTE = [['#0f2a44', '#e8b4a8'], ['#1d5c4a', '#e8efe9'], ['#6b2c3e', '#f2e4e4'], ['#27408b', '#e6ebf7'], ['#3b3b3b', '#ededed'], ['#8a4b14', '#f6ead9'], ['#14606b', '#e1f1f3'], ['#4a2f7a', '#ece6f5']];
  const ICON = '<svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><path d="M10 20h34c4 0 6 2 6 5v55c-2-3-5-4-9-4H10zM90 20H56c-4 0-6 2-6 5v55c2-3 5-4 9-4h31z"/></svg>';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const badgeClass = (status) => (status === 'En espera' ? 'Espera' : status);

  let session = Api.getSession();      // { token, user }
  let books = [];                      // resultado de la búsqueda actual
  let allBooks = [];                   // catálogo completo (chips y estadísticas)
  let loans = [];
  let subject = 'Todos';
  let selectedBook = null;
  let view = 'catalogo';
  let searchTimer;

  const user = () => session && session.user;
  const isLibrarian = () => user() && user().role === 'Bibliotecario';
  const myActiveLoans = () => loans.filter((l) => user() && l.userId === user().id && ACTIVE.includes(l.status));

  const toast = (message) => { const t = $('#ts'); t.textContent = message; t.style.display = 'block'; clearTimeout(toast.timer); toast.timer = setTimeout(() => { t.style.display = 'none'; }, 3500); };
  const openModal = (s) => $(s).classList.add('open');
  const closeModal = (s) => $(s).classList.remove('open');

  // Ejecuta una acción de API mostrando el error al usuario; 401 cierra la sesión.
  async function safely(action) {
    try { return await action(); } catch (error) {
      if (error.status === 401 && session) { logout(); openLogin(); }
      toast(error.message);
      return undefined;
    }
  }

  // ---------- Carga de datos ----------
  async function loadBooks() {
    books = await Api.searchBooks($('#q').value.trim());
    if (!$('#q').value.trim()) allBooks = books;
  }
  async function loadAllBooks() { allBooks = await Api.searchBooks(''); }
  async function loadLoans() { loans = session ? await Api.getLoans() : []; }

  async function refresh(reloadBooks = true) {
    await safely(async () => {
      if (reloadBooks) { await loadBooks(); if ($('#q').value.trim()) await loadAllBooks(); }
      await loadLoans();
    });
    renderHeader();
    ({ catalogo: renderCatalog, reservas: renderLoans, panel: renderPanel })[view]?.();
  }

  // ---------- Navegación ----------
  function go(target) {
    if (['reservas', 'panel'].includes(target) && !session) { toast('Inicia sesión primero'); return openLogin(); }
    if (target === 'panel' && !isLibrarian()) return toast('Solo para bibliotecarios');
    view = target;
    $$('.view').forEach((v) => v.classList.add('hidden'));
    $('#v-' + target).classList.remove('hidden');
    $$('nav a').forEach((a) => a.classList.toggle('on', a.dataset.v === target));
    ({ catalogo: renderCatalog, reservas: renderLoans, panel: renderPanel })[target]?.();
    window.scrollTo(0, 0);
  }
  $('nav').addEventListener('click', (e) => { const a = e.target.closest('a[data-v]'); if (a) { e.preventDefault(); go(a.dataset.v); } });
  $('.logo').addEventListener('click', (e) => { e.preventDefault(); go('catalogo'); });

  // ---------- Catálogo ----------
  function renderChips() {
    const subjects = ['Todos', ...new Set(allBooks.map((b) => b.subject))];
    $('#chips').innerHTML = subjects.map((s) => `<button class="chip${s === subject ? ' on' : ''}" data-c="${esc(s)}">${esc(s)}</button>`).join('');
  }
  function renderCatalog() {
    renderChips();
    const text = $('#q').value.trim();
    let list = books.filter((b) => subject === 'Todos' || b.subject === subject);
    const sort = $('#sort').value;
    list = [...list].sort((a, b) => (sort === 'y' ? b.year - a.year : sort === 'd' ? b.stock - a.stock : a.title.localeCompare(b.title)));
    $('#ttl').textContent = text ? `Resultados para “${text}”` : 'Libros destacados';
    $('#cnt').textContent = list.length + (list.length === 1 ? ' libro encontrado' : ' libros encontrados');
    $('#grid').innerHTML = list.length ? list.map((b) => {
      const colors = PALETTE[b.id % PALETTE.length];
      const mine = myActiveLoans().find((l) => l.bookId === b.id);
      const available = b.stock > 0;
      const label = mine ? '✓ ' + mine.status : available ? 'Reservar' : 'Unirme a la lista';
      return `<article class="book"><div class="cover" style="background:${colors[0]}"><div class="a" style="color:${colors[1]}">${esc(b.author)}</div>${ICON}<div class="t">${esc(b.title)}</div></div>
      <div class="meta"><h3>${esc(b.title)}</h3><p>${esc(b.author)} · ${esc(b.year)}</p><p>${esc(b.publisher)} · ISBN ${esc(b.isbn)}</p>
      <span class="st ${available ? '' : 'no'}"><i></i>${available ? b.stock + ' disponible' + (b.stock > 1 ? 's' : '') : 'Prestado · lista de espera'}</span></div>
      <button class="res ${mine ? 'done' : available ? '' : 'wait'}" data-id="${b.id}" ${mine ? 'disabled' : ''}>${esc(label)}</button></article>`;
    }).join('') : '<div class="empty">No encontramos libros con esa búsqueda. Prueba con otro título, autor o materia.</div>';
  }
  $('#chips').addEventListener('click', (e) => { const c = e.target.dataset.c; if (c) { subject = c; renderCatalog(); } });
  $('#f').addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(searchTimer); refresh().then(() => $('#grid').scrollIntoView({ behavior: 'smooth' })); });
  $('#q').addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(() => refresh(), 250); });
  $('#sort').addEventListener('change', renderCatalog);

  $('#grid').addEventListener('click', (e) => {
    const button = e.target.closest('.res');
    if (!button || button.disabled) return;
    if (!session) { toast('Inicia sesión para reservar'); return openLogin(); }
    selectedBook = books.find((b) => b.id === +button.dataset.id);
    if (!selectedBook) return;
    $('#mt').textContent = `“${selectedBook.title}” — ${selectedBook.author}`;
    const d = new Date(); d.setDate(d.getDate() + (selectedBook.stock > 0 ? 1 : 7));
    $('#pd').min = new Date().toISOString().slice(0, 10);
    $('#pd').value = d.toISOString().slice(0, 10);
    openModal('#m');
  });
  $('#cx').onclick = () => closeModal('#m');
  $('#cf').onclick = async () => {
    const loan = await safely(() => Api.createLoan({ bookId: selectedBook.id, pickupDate: $('#pd').value, place: $('#ps').value }));
    if (!loan) return;
    closeModal('#m');
    await refresh();
    toast(loan.status === 'En espera' ? 'Te uniste a la lista de espera' : `Reserva confirmada: retiro el ${loan.pickupDate} en ${loan.place}.`);
  };

  // ---------- Mis reservas ----------
  function renderLoans() {
    if (!session) return;
    const mine = loans.filter((l) => l.userId === user().id);
    $('#tbRes').innerHTML = mine.map((l) => `<tr><td>${esc(l.bookTitle)}</td><td>${esc(l.pickupDate)}</td><td>${esc(l.place)}</td>
      <td><span class="badge ${badgeClass(l.status)}">${esc(l.status)}</span></td>
      <td>${['Reservado', 'En espera'].includes(l.status) ? `<button class="sm red" data-cancel="${l.id}">Cancelar</button>` : ''}</td></tr>`).join('')
      || '<tr><td colspan="5" style="color:var(--muted)">Aún no tienes reservas.</td></tr>';
  }
  $('#tbRes').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-cancel]'); if (!b) return;
    if (await safely(() => Api.cancelLoan(b.dataset.cancel))) { await refresh(); toast('Reserva cancelada'); }
  });

  // ---------- Panel bibliotecario ----------
  function renderPanel() {
    const count = (status) => loans.filter((l) => l.status === status).length;
    $('#stats').innerHTML = [['Libros', allBooks.length], ['Ejemplares', allBooks.reduce((s, b) => s + b.stock, 0)], ['Reservados', count('Reservado')], ['Prestados', count('Prestado')], ['En espera', count('En espera')]]
      .map(([k, v]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join('');
    $('#tbPre').innerHTML = loans.map((l) => `<tr><td>${esc(l.userName)}</td><td>${esc(l.bookTitle)}</td><td>${esc(l.pickupDate)}</td>
      <td><span class="badge ${badgeClass(l.status)}">${esc(l.status)}</span></td>
      <td>${l.status === 'Reservado' ? `<button class="sm" data-lend="${l.id}">Prestar</button>` : ''}${l.status === 'Prestado' ? `<button class="sm green" data-return="${l.id}">Devolver</button>` : ''}</td></tr>`).join('')
      || '<tr><td colspan="5" style="color:var(--muted)">Sin registros.</td></tr>';
  }
  $('#tbPre').addEventListener('click', async (e) => {
    const lend = e.target.closest('[data-lend]'), ret = e.target.closest('[data-return]');
    if (!lend && !ret) return;
    const done = await safely(() => (lend ? Api.lendLoan(lend.dataset.lend) : Api.returnLoan(ret.dataset.return)));
    if (done) await refresh();
  });
  $('#fLibro').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const book = await safely(() => Api.createBook({ title: f.get('titulo'), author: f.get('autor'), subject: f.get('materia'), isbn: f.get('isbn'), year: f.get('anio'), publisher: f.get('editorial'), stock: f.get('stock') }));
    if (!book) return;
    e.target.reset(); await loadAllBooks(); await refresh(); toast('Libro registrado');
  });

  // ---------- Sesión ----------
  function openLogin() { $('#lerr').textContent = ''; openModal('#ml'); setTimeout(() => $('#correo').focus(), 50); }
  function logout() { Api.logout(); session = null; loans = []; }
  $('#bLogin').onclick = openLogin;
  $('#av').onclick = () => { logout(); renderHeader(); go('catalogo'); refresh(false); toast('Sesión cerrada'); };
  $('#lx').onclick = () => closeModal('#ml');
  $('#fLogin').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const u = await Api.login($('#correo').value, $('#clave').value);
      session = Api.getSession();
      closeModal('#ml'); e.target.reset(); await refresh(false); toast('Bienvenido, ' + u.firstName);
    } catch (error) { $('#lerr').textContent = error.message; }
  });

  // ---------- Modales y cabecera ----------
  $$('.modal').forEach((m) => m.addEventListener('click', (e) => { if (e.target === m) m.classList.remove('open'); }));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $$('.modal.open').forEach((m) => m.classList.remove('open')); });

  function renderHeader() {
    const n = myActiveLoans().length;
    $('#rc').textContent = n + (n === 1 ? ' reserva' : ' reservas');
    $('#bLogin').classList.toggle('hidden', !!session);
    $('#av').classList.toggle('hidden', !session);
    if (session) { $('#av').textContent = (user().firstName[0] + user().lastName[0]).toUpperCase(); $('#av').title = 'Cerrar sesión (' + user().firstName + ')'; }
    $('#navPanel').classList.toggle('hidden', !isLibrarian());
  }

  (async () => { await refresh(); go('catalogo'); })();
})();
