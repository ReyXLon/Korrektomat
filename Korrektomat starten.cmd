@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js fehlt. Bitte die LTS-Version von https://nodejs.org installieren und erneut starten.
  pause
  exit /b 1
)
if not exist node_modules call npm ci
if errorlevel 1 (
  echo Die Einrichtung ist fehlgeschlagen.
  pause
  exit /b 1
)
call npm run lokal
pause
