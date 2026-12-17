@echo off
chcp 65001 >nul
title Biblioteca U.B.E.
cd /d "%~dp0backend"
if not exist .env copy .env.example .env >nul
if not exist node_modules (
  echo Instalando dependencias...
  call npm install
)
echo Preparando base de datos MySQL...
call npm run db:setup
if errorlevel 1 (
  echo.
  echo No se pudo conectar a MySQL. Verifica que MySQL/XAMPP este encendido y revisa DB_USER y DB_PASSWORD en backend\.env
  pause
  exit /b 1
)
start "" http://localhost:3000
echo Servidor en http://localhost:3000  (Ctrl+C para detener)
call npm start
pause
