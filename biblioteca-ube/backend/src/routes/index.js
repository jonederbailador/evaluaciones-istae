const { Router } = require('express');
const createBooksController = require('../controllers/books.controller');
const createAuthController = require('../controllers/auth.controller');
const createLoansController = require('../controllers/loans.controller');
const createBooksRouter = require('./books.routes');
const createAuthRouter = require('./auth.routes');
const createLoansRouter = require('./loans.routes');

function createApiRouter({ bookModel, userModel, loanModel }) {
  const router = Router();
  router.get('/health', (req, res) => res.json({ status: 'ok' }));
  router.use('/auth', createAuthRouter(createAuthController({ userModel })));
  router.use('/libros', createBooksRouter(createBooksController({ bookModel })));
  router.use('/reservas', createLoansRouter(createLoansController({ loanModel })));
  return router;
}

module.exports = createApiRouter;
