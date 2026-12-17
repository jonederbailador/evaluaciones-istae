const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const PLACES = ['Biblioteca central', 'Sala de lectura – Facultades'];

function parseId(rawValue, label) {
  const id = Number.parseInt(rawValue, 10);
  if (!Number.isInteger(id) || id < 1) throw new AppError(`${label} inválido`, 400);
  return id;
}

function parsePickupDate(rawDate) {
  const today = new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(rawDate)) || String(rawDate) < today) {
    throw new AppError('La fecha de retiro debe ser hoy o posterior', 400);
  }
  return rawDate;
}

function createLoansController({ loanModel }) {
  // Bibliotecario ve todas; alumno solo las suyas.
  const getLoans = asyncHandler(async (req, res) => {
    const userId = req.user.role === 'Bibliotecario' ? null : req.user.id;
    res.json({ data: await loanModel.listLoans({ userId }) });
  });

  const createLoan = asyncHandler(async (req, res) => {
    const place = PLACES.includes(req.body.place) ? req.body.place : PLACES[0];
    const loan = await loanModel.createLoan({
      userId: req.user.id,
      bookId: parseId(req.body.bookId, 'Libro'),
      pickupDate: parsePickupDate(req.body.pickupDate),
      place,
    });
    res.status(201).json({ data: loan });
  });

  const cancelLoan = asyncHandler(async (req, res) => {
    const loan = await loanModel.cancelLoan({ loanId: parseId(req.params.id, 'Reserva'), requester: req.user });
    res.json({ data: loan });
  });

  const lendLoan = asyncHandler(async (req, res) => {
    res.json({ data: await loanModel.markAsLent(parseId(req.params.id, 'Reserva')) });
  });

  const returnLoan = asyncHandler(async (req, res) => {
    res.json({ data: await loanModel.markAsReturned(parseId(req.params.id, 'Reserva')) });
  });

  return { getLoans, createLoan, cancelLoan, lendLoan, returnLoan };
}

module.exports = createLoansController;
