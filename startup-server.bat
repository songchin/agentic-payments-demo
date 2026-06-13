@echo off
title Agentic Payments Sandbox
cd /d "%~dp0"

echo.
echo  ================================================
echo    AGENTIC PAYMENTS SANDBOX
echo  ================================================
echo.

:: ── Verify PM2 is installed ──────────────────────
where pm2 >nul 2>&1
if errorlevel 1 (
    echo  [ERROR] pm2 not found.
    echo          Run: npm install -g pm2 pm2-windows-startup
    echo.
    pause
    exit /b 1
)

:: ── Start or restart all servers via ecosystem ───
:: startOrRestart = starts if new, restarts if already registered
echo  [1/3] Starting servers via PM2...
call pm2 startOrRestart ecosystem.config.cjs

:: Wait for processes to spin up
timeout /t 4 /nobreak >nul

:: ── Persist process list (survives reboots) ──────
echo  [2/3] Saving PM2 process list...
call pm2 save --force

:: ── Show live status ─────────────────────────────
echo  [3/3] Process status:
call pm2 list

:: ── Detect network IPs ───────────────────────────
for /f "tokens=2 delims=:" %%a in ('powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -like '*Wi-Fi*' -or $_.InterfaceAlias -like '*Wireless*' }).IPAddress" 2^>nul') do set WIFI_IP=%%a
set WIFI_IP=%WIFI_IP: =%

for /f "tokens=2 delims=:" %%a in ('powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { ($_.InterfaceAlias -like '*Ethernet*' -or $_.InterfaceAlias -like '*LAN*') -and $_.IPAddress -notlike '169.*' }).IPAddress" 2^>nul') do set ETH_IP=%%a
set ETH_IP=%ETH_IP: =%

echo.
echo  ── Access URLs ──────────────────────────────────
echo    Local:     http://localhost:5173
if not "%WIFI_IP%"=="" echo    Wi-Fi:     http://%WIFI_IP%:5173
if not "%ETH_IP%"==""  echo    Ethernet:  http://%ETH_IP%:5173
echo.
echo  ── PM2 Commands ─────────────────────────────────
echo    pm2 status        view process health
echo    pm2 logs          live log stream
echo    pm2 restart all   restart both servers
echo    pm2 stop all      stop both servers
echo    pm2 resurrect     restore after reboot
echo.
echo  Servers run in background. Safe to close this window.
echo.
pause
