const pool = require('../config/db');
const AppError = require('../utils/AppError');

const ACTIVE_STATUSES = ['Reservado', 'Prestado', 'En espera'];
const MAX_ACTIVE_LOANS = 3;

const LOAN_SELECT = `
  SELECT p.ID_Prestamo AS id, p.ID_Usuario AS userId, CONCAT(u.Nombre, ' ', u.Apellido) AS userName,
         p.ID_Libro AS bookId, l.Titulo AS bookTitle, DATE_FORMAT(p.Fecha_Prestamo, '%Y-%m-%d') AS pickupDate,
         p.Sede AS place, p.Estado AS status
  FROM Prestamos p
  JOIN Usuarios u ON u.ID_Usuario = p.ID_Usuario
  JOIN Libros l ON l.ID_Libro = p.ID_Libro`;

/** Ejecuta `work(connection)` dentro de una transacción (commit/rollback automático). */
async function withTransaction(work) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function lockLoan(connection, loanId) {
  const [rows] = await connection.query('SELECT * FROM Prestamos WHERE ID_Prestamo = ? FOR UPDATE', [loanId]);
  if (!rows[0]) throw new AppError('Reserva no encontrada', 404);
  return rows[0];
}

/** Devuelve un ejemplar al stock y, si hay lista de espera, reserva para el primero. */
async function releaseCopy(connection, bookId) {
  await connection.query('UPDATE Libros SET Stock_Disponible = Stock_Disponible + 1 WHERE ID_Libro = ?', [bookId]);
  const [waiting] = await connection.query(
    "SELECT ID_Prestamo FROM Prestamos WHERE ID_Libro = ? AND Estado = 'En espera' ORDER BY ID_Prestamo LIMIT 1 FOR UPDATE",
    [bookId],
  );
  if (waiting[0]) {
    await connection.query("UPDATE Prestamos SET Estado = 'Reservado' WHERE ID_Prestamo = ?", [waiting[0].ID_Prestamo]);
    await connection.query('UPDATE Libros SET Stock_Disponible = Stock_Disponible - 1 WHERE ID_Libro = ?', [bookId]);
  }
}

async function findLoanById(loanId, connection = pool) {
  const [rows] = await connection.query(`${LOAN_SELECT} WHERE p.ID_Prestamo = ?`, [loanId]);
  return rows[0] || null;
}

async function listLoans({ userId = null } = {}) {
  const where = userId ? 'WHERE p.ID_Usuario = ?' : '';
  const [rows] = await pool.query(`${LOAN_SELECT} ${where} ORDER BY p.ID_Prestamo DESC`, userId ? [userId] : []);
  return rows;
}

async function createLoan({ userId, bookId, pickupDate, place }) {
  return withTransaction(async (connection) => {
    const [books] = await connection.query('SELECT Stock_Disponible FROM Libros WHERE ID_Libro = ? FOR UPDATE', [bookId]);
    if (!books[0]) throw new AppError('Libro no encontrado', 404);

    const [active] = await connection.query(
      'SELECT ID_Libro FROM Prestamos WHERE ID_Usuario = ? AND Estado IN (?)', [userId, ACTIVE_STATUSES],
    );
    if (active.length >= MAX_ACTIVE_LOANS) throw new AppError(`Máximo ${MAX_ACTIVE_LOANS} reservas activas`, 409);
    if (active.some((row) => row.ID_Libro === bookId)) throw new AppError('Ya tienes una reserva de este libro', 409);

    const hasStock = books[0].Stock_Disponible > 0;
    if (hasStock) await connection.query('UPDATE Libros SET Stock_Disponible = Stock_Disponible - 1 WHERE ID_Libro = ?', [bookId]);
    const [result] = await connection.query(
      'INSERT INTO Prestamos (ID_Usuario, ID_Libro, Fecha_Prestamo, Sede, Estado) VALUES (?, ?, ?, ?, ?)',
      [userId, bookId, pickupDate, place, hasStock ? 'Reservado' : 'En espera'],
    );
    return findLoanById(result.insertId, connection);
  });
}

async function cancelLoan({ loanId, requester }) {
  return withTransaction(async (connection) => {
    const loan = await lockLoan(connection, loanId);
    const isOwner = loan.ID_Usuario === requester.id;
    if (!isOwner && requester.role !== 'Bibliotecario') throw new AppError('No puedes cancelar esta reserva', 403);
    if (!['Reservado', 'En espera'].includes(loan.Estado)) throw new AppError(`No se puede cancelar una reserva "${loan.Estado}"`, 409);

    await connection.query("UPDATE Prestamos SET Estado = 'Cancelado' WHERE ID_Prestamo = ?", [loanId]);
    if (loan.Estado === 'Reservado') await releaseCopy(connection, loan.ID_Libro);
    return findLoanById(loanId, connection);
  });
}

async function markAsLent(loanId) {
  return withTransaction(async (connection) => {
    const loan = await lockLoan(connection, loanId);
    if (loan.Estado !== 'Reservado') throw new AppError('Solo se puede prestar una reserva en estado "Reservado"', 409);
    await connection.query("UPDATE Prestamos SET Estado = 'Prestado' WHERE ID_Prestamo = ?", [loanId]);
    return findLoanById(loanId, connection);
  });
}

async function markAsReturned(loanId) {
  return withTransaction(async (connection) => {
    const loan = await lockLoan(connection, loanId);
    if (loan.Estado !== 'Prestado') throw new AppError('Solo se puede devolver un libro "Prestado"', 409);
    await connection.query("UPDATE Prestamos SET Estado = 'Devuelto', Fecha_Devolucion = CURDATE() WHERE ID_Prestamo = ?", [loanId]);
    await releaseCopy(connection, loan.ID_Libro);
    return findLoanById(loanId, connection);
  });
}

module.exports = { listLoans, createLoan, cancelLoan, markAsLent, markAsReturned };
