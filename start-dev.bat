@echo off
rem Starts the dev preview server (Vite) for the web app on http://localhost:5173 in its own window, then opens it in the
rem browser. If a server is already listening on that port, it only opens the browser. Stop it with stop-dev.bat, or close
rem the server window.
setlocal
set PORT=5173
set URL=http://localhost:%PORT%/

netstat -ano | findstr /r /c:":%PORT% .*LISTENING" >nul
if not errorlevel 1 (
  echo The dev server is already running at %URL%
  start "" "%URL%"
  exit /b 0
)

cd /d "%~dp0web"
if not exist node_modules (
  echo Installing the web app's packages, this happens once...
  call npm install || (echo npm install failed. & pause & exit /b 1)
)

start "Community Profiles dev server" cmd /k npx vite --port %PORT% --strictPort
echo Starting the dev server at %URL% ...

rem Wait up to 30 seconds for the server to listen before opening the browser (ping waits about a second, and works
rem without an interactive console, unlike timeout).
for /l %%i in (1,1,30) do (
  netstat -ano | findstr /r /c:":%PORT% .*LISTENING" >nul && goto ready
  ping -n 2 127.0.0.1 >nul
)
echo The server did not start within 30 seconds; check its window for errors.
exit /b 1

:ready
start "" "%URL%"
echo Opened %URL%
