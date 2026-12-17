const { Router } = require('express');
const { authenticate, requireRole } = require('../middlewares/auth');

function createLoansRouter(loansController) {
  const router = Router();
  const librarianOnly = requireRole('Bibliotecario');
  router.use(authenticate);
  router.get('/', loansController.getLoans);                                   // propias (alumno) o todas (bibliotecario)
  router.post('/', loansController.createLoan);                                // reservar / lista de espera
  router.patch('/:id/cancelar', loansController.cancelLoan);
  router.patch('/:id/prestar', librarianOnly, loansController.lendLoan);
  router.patch('/:id/devolver', librarianOnly, loansController.returnLoan);
  return router;
}

module.exports = createLoansRouter;
