// Datos iniciales. Las claves se guardan con hash (bcrypt), nunca en texto plano.
const DEMO_USERS = [
  { firstName: 'Juan', lastName: 'Pérez', email: 'alumno@ube.edu.ec', password: '1234', role: 'Alumno' },
  { firstName: 'Lucía', lastName: 'Mora', email: 'biblio@ube.edu.ec', password: '1234', role: 'Bibliotecario' },
];

const DEMO_BOOKS = [
  ['Introducción a los Algoritmos', 'Cormen, T.', 'Ingeniería', '9780262046305', 2022, 'MIT Press', 3],
  ['Cálculo de una variable', 'Stewart, J.', 'Matemáticas', '9786075226347', 2021, 'Cengage', 2],
  ['Cien años de soledad', 'García Márquez, G.', 'Literatura', '9788420471839', 1967, 'Sudamericana', 4],
  ['Derecho Constitucional del Ecuador', 'Ávila Santamaría, R.', 'Derecho', '9789978184011', 2019, 'CEDEC', 0],
  ['Administración de empresas', 'Chiavenato, I.', 'Administración', '9786071513182', 2020, 'McGraw-Hill', 2],
  ['Fundamentos de Anatomía', 'Netter, F.', 'Salud', '9788491135210', 2023, 'Elsevier', 1],
  ['Psicología del aprendizaje', 'Woolfolk, A.', 'Educación', '9786073222181', 2018, 'Pearson', 3],
  ['Macroeconomía', 'Mankiw, G.', 'Economía', '9788490226438', 2022, 'Cengage', 0],
  ['Física universitaria', 'Young, H.', 'Ingeniería', '9786073221412', 2020, 'Pearson', 5],
  ['Metodología de la investigación', 'Hernández Sampieri, R.', 'Educación', '9781456223960', 2018, 'McGraw-Hill', 4],
  ['Huasipungo', 'Icaza, J.', 'Literatura', '9789978181010', 1934, 'Libresa', 6],
  ['Contabilidad financiera', 'Horngren, C.', 'Administración', '9786073238816', 2021, 'Pearson', 2],
];

module.exports = { DEMO_USERS, DEMO_BOOKS };
