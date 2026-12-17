const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const config = require('./config/env');
const createApiRouter = require('./routes');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');

const FRONTEND_DIR = path.join(__dirname, '../../frontend');

function createApp(models = {}) {
  const {
    bookModel = require('./models/book.model'),
    userModel = require('./models/user.model'),
    loanModel = require('./models/loan.model'),
  } = models;

  const app = express();
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json());
  app.use('/api', createApiRouter({ bookModel, userModel, loanModel }));
  app.use('/api', notFoundHandler);
  app.use(express.static(FRONTEND_DIR)); // el frontend se sirve desde el mismo servidor
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = createApp;
