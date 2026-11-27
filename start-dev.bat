@echo off
rem Start the web dev server (Vite) in its own window and open the atlas and the current app.
rem Stop it with stop-dev.bat, or close the "Community Profiles dev server" window.
setlocal
cd /d "%~dp0web"

if not exist node_modules (
  echo Installing web dependencies...
  call npm install || goto :fail
)

netstat -ano | findstr /r /c:":5173 .*LISTENING" >nul
if not errorlevel 1 (
  echo The dev server is already running on port 5173.
) else (
  start "Community Profiles dev server" cmd /k "npm run dev -- --port 5173 --strictPort"
  echo Starting the dev server...
  rem wait about five seconds for Vite (ping works where timeout cannot read the console)
  ping -n 6 127.0.0.1 >nul
)

start "" "http://localhost:5173/atlas.html"
echo.
echo   Atlas:       http://localhost:5173/atlas.html
echo   Current app: http://localhost:5173/
echo   Stop with:   stop-dev.bat
exit /b 0

:fail
echo Could not install the web dependencies. Check that Node.js is installed.
exit /b 1
