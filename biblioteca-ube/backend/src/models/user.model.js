const pool = require('../config/db');

async function findUserByEmail(email) {
  const [rows] = await pool.query(
    `SELECT ID_Usuario AS id, Nombre AS firstName, Apellido AS lastName, Correo AS email,
            Clave_Hash AS passwordHash, Rol AS role
     FROM Usuarios WHERE Correo = ? LIMIT 1`,
    [email],
  );
  return rows[0] || null;
}

module.exports = { findUserByEmail };
