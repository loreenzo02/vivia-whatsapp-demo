@echo off
rem Doble clic para arrancar la demo: instala lo que falte, prepara la base de datos y abre el chat.
title Vivia - Demo
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Falta Node.js 22 o superior. Descargalo de https://nodejs.org
  goto :error
)

netstat -ano | findstr "LISTENING" | findstr ":3000 " >nul
if not errorlevel 1 (
  echo El puerto 3000 ya esta en uso. Si la demo ya esta abierta, entra en http://localhost:3000/chat
  echo Si no, cierra el programa que lo usa y vuelve a intentarlo.
  goto :error
)

if not exist "node_modules\.package-lock.json" (
  echo Instalando dependencias, solo la primera vez...
  call npm ci
  if errorlevel 1 goto :error
)

echo Preparando la base de datos...
call npm run --silent setup
if errorlevel 1 goto :error

rem Espera en segundo plano a que la web responda y abre el navegador.
start "" /b powershell -NoProfile -Command "for ($i = 0; $i -lt 60; $i++) { try { Invoke-WebRequest -UseBasicParsing http://localhost:3000/chat | Out-Null; Start-Process http://localhost:3000/chat; break } catch { Start-Sleep 1 } }"

echo.
echo Para parar la demo, cierra esta ventana.
call npm run dev
exit /b

:error
echo.
pause
exit /b 1
