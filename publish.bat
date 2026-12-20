@echo off
title Pulse - publish to GitHub
cd /d "%~dp0"
where git >nul 2>nul
if errorlevel 1 (
  echo Git is required. Opening the download page...
  start https://git-scm.com/downloads
  pause
  exit /b 1
)
if not exist ".git" git init -q -b main
git add -A
git commit -q -m "Pulse social app" >nul 2>nul

set REPO=
where gh >nul 2>nul
if not errorlevel 1 (
  gh auth status >nul 2>nul
  if not errorlevel 1 (
    echo Creating a public GitHub repo with your GitHub login...
    gh repo create pulse-social --public --source=. --push
    for /f "delims=" %%i in ('gh repo view --json url -q .url') do set REPO=%%i
  )
)
if "%REPO%"=="" (
  echo.
  echo 1^) Open https://github.com/new   2^) name it pulse-social, keep it Public, do NOT add a README   3^) click Create
  set /p REPO=Paste the repository URL here ^(e.g. https://github.com/you/pulse-social^): 
  git remote remove origin >nul 2>nul
  git remote add origin %REPO%.git
  git push -u origin main || (echo Push failed - check the URL and that you are logged in to GitHub. & pause & exit /b 1)
)
echo.
echo Done! Code is at: %REPO%
echo Opening the one-click Render deploy page - paste your MONGODB_URI there and click Deploy.
start https://render.com/deploy?repo=%REPO%
pause
