const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const MAX_SEARCH_LENGTH = 100;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

function parseSearchText(rawQuery) {
  return typeof rawQuery === 'string' ? rawQuery.trim().slice(0, MAX_SEARCH_LENGTH) : '';
}

function parsePositiveInt(rawValue, fallback, max = Number.MAX_SAFE_INTEGER) {
  const parsed = Number.parseInt(rawValue, 10);
  if (!Number.isInteger(parsed) || parsed < 0) return fallback;
  return Math.min(parsed, max);
}

function parseNewBook(body) {
  const text = (value) => String(value ?? '').trim();
  const book = {
    title: text(body.title), author: text(body.author), subject: text(body.subject) || 'General',
    isbn: text(body.isbn), publisher: text(body.publisher),
    year: Number.parseInt(body.year, 10), stock: Number.parseInt(body.stock, 10),
  };
  if (!book.title || !book.author || !book.publisher) throw new AppError('Título, autor y editorial son obligatorios');
  if (!/^[0-9Xx-]{10,17}$/.test(book.isbn)) throw new AppError('ISBN inválido (10 a 13 dígitos)');
  if (!Number.isInteger(book.year) || book.year < 1000 || book.year > 2100) throw new AppError('Año inválido');
  if (!Number.isInteger(book.stock) || book.stock < 0) throw new AppError('Stock inválido');
  return book;
}

/** Fábrica: recibe el modelo (inyección de dependencias) para poder probar sin base de datos. */
function createBooksController({ bookModel }) {
  const getBooks = asyncHandler(async (req, res) => {
    const searchText = parseSearchText(req.query.q);
    const limit = parsePositiveInt(req.query.limit, DEFAULT_LIMIT, MAX_LIMIT) || DEFAULT_LIMIT;
    const offset = parsePositiveInt(req.query.offset, 0);
    const books = await bookModel.searchBooks({ searchText, limit, offset });
    res.json({ total: books.length, data: books });
  });

  const getBookById = asyncHandler(async (req, res) => {
    const bookId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(bookId) || bookId < 1) throw new AppError('El id debe ser un entero positivo', 400);
    const book = await bookModel.findBookById(bookId);
    if (!book) throw new AppError('Libro no encontrado', 404);
    res.json({ data: book });
  });

  const createBook = asyncHandler(async (req, res) => {
    const newBook = parseNewBook(req.body);
    if (await bookModel.isbnExists(newBook.isbn)) throw new AppError('Ya existe un libro con ese ISBN', 409);
    res.status(201).json({ data: await bookModel.createBook(newBook) });
  });

  return { getBooks, getBookById, createBook };
}

module.exports = createBooksController;
