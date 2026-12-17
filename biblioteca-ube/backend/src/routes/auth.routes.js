const { Router } = require('express');

function createAuthRouter(authController) {
  const router = Router();
  router.post('/login', authController.login);
  return router;
}

module.exports = createAuthRouter;
