@echo off
cd /d "%~dp0"
if not exist "dist\index.html" (
  call npm.cmd run build
  if errorlevel 1 goto error
)
node node_modules\vite\bin\vite.js preview --host 127.0.0.1 --port 4173 --strictPort --open
if errorlevel 1 goto error
exit /b
:error
echo No se pudo iniciar. Revisa Node.js, las dependencias y el puerto 4173.
pause