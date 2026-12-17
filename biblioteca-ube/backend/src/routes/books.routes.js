const { Router } = require('express');
const { authenticate, requireRole } = require('../middlewares/auth');

function createBooksRouter(booksController) {
  const router = Router();
  router.get('/', booksController.getBooks);        // GET  /api/libros?q=texto
  router.get('/:id', booksController.getBookById);  // GET  /api/libros/:id
  router.post('/', authenticate, requireRole('Bibliotecario'), booksController.createBook);
  return router;
}

module.exports = createBooksRouter;
