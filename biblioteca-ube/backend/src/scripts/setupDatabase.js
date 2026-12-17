// Uso: npm run db:setup  → crea la BD, las tablas y los datos de ejemplo (sin necesitar el cliente mysql).
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const { db } = require('../config/env');
const { DEMO_USERS, DEMO_BOOKS } = require('../../database/seed');

// Actualiza bases creadas con una versión anterior del esquema.
async function ensureColumn(connection, table, column, definition) {
  const [rows] = await connection.query(
    'SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?',
    [db.database, table, column],
  );
  if (rows.length === 0) {
    await connection.query(`ALTER TABLE \`${db.database}\`.\`${table}\` ADD COLUMN \`${column}\` ${definition}`);
  }
}

async function setupDatabase() {
  const connection = await mysql.createConnection({
    host: db.host, port: db.port, user: db.user, password: db.password, multipleStatements: true, charset: 'utf8mb4',
  });
  const schemaSql = fs.readFileSync(path.join(__dirname, '../../database/schema.sql'), 'utf8')
    .replace(/biblioteca_ube/g, db.database);
  await connection.query(schemaSql);
  await ensureColumn(connection, 'Libros', 'Materia', "VARCHAR(80) NOT NULL DEFAULT 'General'");
  await ensureColumn(connection, 'Prestamos', 'Sede', "VARCHAR(80) NOT NULL DEFAULT 'Biblioteca central'");

  for (const user of DEMO_USERS) {
    const passwordHash = await bcrypt.hash(user.password, 10);
    await connection.query(
      'INSERT IGNORE INTO Usuarios (Nombre, Apellido, Correo, Clave_Hash, Rol) VALUES (?, ?, ?, ?, ?)',
      [user.firstName, user.lastName, user.email, passwordHash, user.role],
    );
  }
  await connection.query(
    'INSERT INTO Libros (Titulo, Autor, Materia, ISBN, Anio, Editorial, Stock_Disponible) VALUES ? ON DUPLICATE KEY UPDATE Materia = VALUES(Materia)',
    [DEMO_BOOKS],
  );
  await connection.end();
  console.log(`Base de datos "${db.database}" lista (usuarios y libros de ejemplo cargados).`);
}

setupDatabase().catch((error) => {
  console.error('No se pudo preparar la base de datos:', error.message);
  process.exit(1);
});
