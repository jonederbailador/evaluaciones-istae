-- Biblioteca U.B.E. · esquema MySQL (modelo ER: Usuarios, Libros, Prestamos)
CREATE DATABASE IF NOT EXISTS biblioteca_ube CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE biblioteca_ube;

CREATE TABLE IF NOT EXISTS Usuarios (
  ID_Usuario INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  Nombre     VARCHAR(80)  NOT NULL,
  Apellido   VARCHAR(80)  NOT NULL,
  Correo     VARCHAR(120) NOT NULL UNIQUE,
  Clave_Hash VARCHAR(255) NOT NULL,
  Rol        ENUM('Alumno','Bibliotecario') NOT NULL DEFAULT 'Alumno'
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Libros (
  ID_Libro         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  Titulo           VARCHAR(200) NOT NULL,
  Autor            VARCHAR(150) NOT NULL,
  Materia          VARCHAR(80)  NOT NULL DEFAULT 'General',
  ISBN             VARCHAR(17)  NOT NULL UNIQUE,
  Anio             SMALLINT UNSIGNED NOT NULL,
  Editorial        VARCHAR(120) NOT NULL,
  Stock_Disponible INT UNSIGNED NOT NULL DEFAULT 0,
  INDEX idx_libros_titulo (Titulo),
  INDEX idx_libros_autor (Autor)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Prestamos (
  ID_Prestamo      INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ID_Usuario       INT UNSIGNED NOT NULL,
  ID_Libro         INT UNSIGNED NOT NULL,
  Fecha_Prestamo   DATE NOT NULL,
  Fecha_Devolucion DATE NULL,
  Sede             VARCHAR(80) NOT NULL DEFAULT 'Biblioteca central',
  Estado           ENUM('Reservado','Prestado','Devuelto','Cancelado','En espera') NOT NULL DEFAULT 'Reservado',
  CONSTRAINT fk_prestamos_usuario FOREIGN KEY (ID_Usuario) REFERENCES Usuarios (ID_Usuario),
  CONSTRAINT fk_prestamos_libro   FOREIGN KEY (ID_Libro)   REFERENCES Libros (ID_Libro)
) ENGINE=InnoDB;
