@echo off
title Pulse - starting...
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Node.js is required to run Pulse. Opening the download page...
  echo  Install the LTS version, then double-click start.bat again.
  start https://nodejs.org/en/download
  pause
  exit /b 1
)

if not exist "frontend\dist\index.html" (
  echo Building the app for the first time...
  pushd frontend
  call npm install --no-audit --no-fund || (popd & pause & exit /b 1)
  call npm run build || (popd & pause & exit /b 1)
  popd
)

pushd backend
if not exist "node_modules" (
  echo Installing server packages - first run only...
  call npm install --no-audit --no-fund || (popd & pause & exit /b 1)
)
title Pulse - running (close this window to stop)
set AUTO_OPEN=1
node server.js
popd
pause
