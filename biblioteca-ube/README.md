# Sistema de Biblioteca · Universidad U.B.E.

Aplicación unificada: **frontend** (HTML + CSS + JS puro) servido por el **backend** (Node.js + Express + MySQL).

```
BIBLIOTECA_UBE_UNIFICADO/
├─ INICIAR.bat          ← doble clic: instala, prepara la BD y abre el sistema
├─ backend/
│  ├─ src/ config · models · controllers · routes · middlewares · utils · scripts
│  ├─ database/         schema.sql + seed.js (datos de ejemplo)
│  ├─ tests/            npm test
│  └─ .env              credenciales (se crea desde .env.example)
└─ frontend/            index.html · css/ · js/ (api.js, app.js)
```

## Ejecutar
1. Tener **Node.js 18+** y **MySQL** encendido (XAMPP/MySQL).
2. Si MySQL tiene clave, editar `backend/.env` (`DB_USER`, `DB_PASSWORD`).
3. Doble clic en `INICIAR.bat` → abre http://localhost:3000

Manual: `cd backend && npm install && npm run db:setup && npm start`

## Usuarios de prueba (clave `1234`)
- Alumno: `alumno@ube.edu.ec`
- Bibliotecario: `biblio@ube.edu.ec`

## API
| Método | Ruta | Acceso |
|---|---|---|
| POST | `/api/auth/login` | público |
| GET | `/api/libros?q=texto` | público (busca título, autor, materia, ISBN, editorial) |
| GET | `/api/libros/:id` | público |
| POST | `/api/libros` | bibliotecario |
| GET | `/api/reservas` | propias (alumno) / todas (bibliotecario) |
| POST | `/api/reservas` | usuario con sesión (máx. 3 activas; sin stock → lista de espera) |
| PATCH | `/api/reservas/:id/cancelar` | dueño o bibliotecario |
| PATCH | `/api/reservas/:id/prestar` · `/devolver` | bibliotecario |

Al devolver o cancelar un ejemplar, la reserva pasa automáticamente al primero de la lista de espera.
Seguridad: clave con bcrypt, sesión JWT, consultas parametrizadas, transacciones en reservas/préstamos, helmet.
Git Flow: ramas `main` (producción), `develop`, `feature/*` con Pull Request.
