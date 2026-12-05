@echo off
rem Stops the dev preview server: whatever is listening on http://localhost:5173 (started by start-dev.bat or by hand),
rem together with the window it runs in.
setlocal
set PORT=5173
set FOUND=

for /f "tokens=5" %%p in ('netstat -ano ^| findstr /r /c:":%PORT% .*LISTENING"') do (
  set FOUND=1
  taskkill /PID %%p /T /F >nul 2>&1 && echo Stopped the dev server ^(process %%p^).
)

if not defined FOUND echo No dev server is running on port %PORT%.
