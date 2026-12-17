const mysql = require('mysql2/promise');
const { db } = require('./env');

// Pool de conexiones reutilizable: evita abrir una conexión por petición.
const pool = mysql.createPool({
  host: db.host,
  port: db.port,
  user: db.user,
  password: db.password,
  database: db.database,
  connectionLimit: db.connectionLimit,
  waitForConnections: true,
  charset: 'utf8mb4',
});

module.exports = pool;
