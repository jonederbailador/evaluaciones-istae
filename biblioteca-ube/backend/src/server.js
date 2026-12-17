const config = require('./config/env');
const pool = require('./config/db');
const createApp = require('./app');

async function startServer() {
  await pool.query('SELECT 1'); // falla rápido si MySQL no responde
  createApp().listen(config.port, () => {
    console.log(`API Biblioteca U.B.E. en http://localhost:${config.port}/api`);
  });
}

startServer().catch((error) => {
  console.error('No se pudo iniciar el servidor:', error.message);
  process.exit(1);
});
