@echo off
rem Stop the web dev server started by start-dev.bat (whatever is listening on port 5173).
setlocal
set found=
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /r /c:":5173 .*LISTENING"') do (
  if not "%%p"=="0" (
    taskkill /pid %%p /t /f >nul 2>&1 && set found=1
  )
)
taskkill /fi "WINDOWTITLE eq Community Profiles dev server*" /t /f >nul 2>&1
if defined found (
  echo Dev server stopped.
) else (
  echo No dev server was running on port 5173.
)
exit /b 0
