@echo off
setlocal
title NetCalc 1.0 - Local Launcher
cd /d "%~dp0"
echo =====================================
echo       99Labs NETCALC VERSION 1.0
echo =====================================
echo Starting local server on port 8875...
where py >nul 2>nul
if %errorlevel%==0 (
  start "NetCalc Server" /min py -3 -m http.server 8875 --bind 127.0.0.1
) else (
  where python >nul 2>nul
  if errorlevel 1 (
    echo Python 3 was not found. Install Python 3 and try again.
    pause
    exit /b 1
  )
  start "NetCalc Server" /min python -m http.server 8875 --bind 127.0.0.1
)
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8875/"
echo NetCalc is available at http://127.0.0.1:8875/
echo Close the minimized server window to stop the server.
pause
