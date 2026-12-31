@echo off
setlocal
title NetCalc 1.0 - LAN Launcher
cd /d "%~dp0"
echo =====================================
echo       99Labs NETCALC VERSION 1.0
echo             LAN SERVER
echo =====================================
echo Starting LAN server on port 8876...
where py >nul 2>nul
if %errorlevel%==0 (
  start "NetCalc LAN Server" /min py -3 -m http.server 8876 --bind 0.0.0.0
) else (
  where python >nul 2>nul
  if errorlevel 1 (
    echo Python 3 was not found. Install Python 3 and try again.
    pause
    exit /b 1
  )
  start "NetCalc LAN Server" /min python -m http.server 8876 --bind 0.0.0.0
)
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8876/"
echo LAN server is available on port 8876.
echo On another device, open http://YOUR-COMPUTER-IP:8876/
echo Allow Python through Windows Firewall on private networks only.
echo Close the minimized server window to stop the server.
pause
