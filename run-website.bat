@echo off
setlocal
pushd "%~dp0"

title AnimatedPySpark - Local Web Server

echo ==================================================
echo   AnimatedPySpark - Local Website Launcher
echo ==================================================
echo.

where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js / npm was not found in PATH.
  echo Please install Node.js LTS from https://nodejs.org/ and try again.
  echo.
  pause
  popd
  exit /b 1
)

if not exist "node_modules" (
  echo [1/2] Installing dependencies ^(first-time setup^)...
  call npm.cmd install
  if errorlevel 1 (
    echo.
    echo [ERROR] npm install failed. Check the messages above.
    pause
    popd
    exit /b 1
  )
)

set "OPEN_FLAG=--open"
if /I "%~1"=="--no-open" set "OPEN_FLAG="
if /I "%~2"=="--no-open" set "OPEN_FLAG="

if /I "%~1"=="--preview" (
  echo [1/2] Building production bundle...
  call npm.cmd run build
  if errorlevel 1 (
    echo.
    echo [ERROR] Production build failed.
    pause
    popd
    exit /b 1
  )
  echo [2/2] Starting production preview server...
  echo Press Ctrl+C in this window to stop the server.
  echo.
  call npm.cmd run preview -- --host 127.0.0.1 %OPEN_FLAG%
) else (
  echo Starting AnimatedPySpark Vite dev server...
  echo Your browser will open automatically. Press Ctrl+C to stop.
  echo.
  call npm.cmd run dev -- --host 127.0.0.1 %OPEN_FLAG%
)

if errorlevel 1 (
  echo.
  echo [ERROR] Server exited unexpectedly.
  pause
  popd
  exit /b 1
)

popd
endlocal
