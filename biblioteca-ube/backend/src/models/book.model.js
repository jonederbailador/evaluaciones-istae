const pool = require('../config/db');
const escapeLike = require('../utils/escapeLike');

const BOOK_COLUMNS = `
  ID_Libro AS id, Titulo AS title, Autor AS author, Materia AS subject, ISBN AS isbn,
  Anio AS year, Editorial AS publisher, Stock_Disponible AS stock`;

/** Busca por título, autor, materia, ISBN o editorial con consulta parametrizada (anti inyección SQL). */
async function searchBooks({ searchText = '', limit = 20, offset = 0 }) {
  const pattern = `%${escapeLike(searchText)}%`;
  const sql = `
    SELECT ${BOOK_COLUMNS}
    FROM Libros
    WHERE Titulo LIKE ? OR Autor LIKE ? OR Materia LIKE ? OR ISBN LIKE ? OR Editorial LIKE ?
    ORDER BY Titulo ASC
    LIMIT ? OFFSET ?`;
  const [rows] = await pool.query(sql, [pattern, pattern, pattern, pattern, pattern, limit, offset]);
  return rows;
}

async function findBookById(bookId) {
  const [rows] = await pool.query(`SELECT ${BOOK_COLUMNS} FROM Libros WHERE ID_Libro = ?`, [bookId]);
  return rows[0] || null;
}

async function isbnExists(isbn) {
  const [rows] = await pool.query('SELECT 1 FROM Libros WHERE ISBN = ? LIMIT 1', [isbn]);
  return rows.length > 0;
}

async function createBook({ title, author, subject, isbn, year, publisher, stock }) {
  const [result] = await pool.query(
    'INSERT INTO Libros (Titulo, Autor, Materia, ISBN, Anio, Editorial, Stock_Disponible) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [title, author, subject, isbn, year, publisher, stock],
  );
  return findBookById(result.insertId);
}

module.exports = { searchBooks, findBookById, isbnExists, createBook };
