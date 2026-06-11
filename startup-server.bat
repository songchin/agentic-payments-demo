@echo off
title Autonome Server Launcher

echo ================================================
echo   AUTONOME - Agentic Payment Sandbox
echo ================================================
echo.

:: Get WiFi IP address
for /f "tokens=2 delims=:" %%a in ('powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -like '*Wi-Fi*' -or $_.InterfaceAlias -like '*Wireless*' }).IPAddress"') do set WIFI_IP=%%a
set WIFI_IP=%WIFI_IP: =%

:: Get Ethernet IP address
for /f "tokens=2 delims=:" %%a in ('powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { ($_.InterfaceAlias -like '*Ethernet*' -or $_.InterfaceAlias -like '*LAN*') -and $_.IPAddress -notlike '169.*' }).IPAddress"') do set ETH_IP=%%a
set ETH_IP=%ETH_IP: =%

:start

echo Starting backend (FastAPI) on port 8000...
start "Autonome Backend" powershell -NoExit -Command "cd /d '%~dp0'; Write-Host 'Starting FastAPI backend...' -ForegroundColor Cyan; venv\Scripts\activate; uvicorn ledger:app --reload --host 0.0.0.0 --port 8000"

echo Starting frontend (Vite) on port 5173...
start "Autonome Frontend" powershell -NoExit -Command "cd /d '%~dp0frontend'; Write-Host 'Starting Vite frontend...' -ForegroundColor Cyan; npm run dev -- --host"

echo.
echo ================================================
echo   Both servers are launching in new windows.
echo   Keep those windows open to stay running.
echo ================================================
echo.
echo   Local:     http://localhost:5173
if not "%WIFI_IP%"=="" (
    echo   Wi-Fi:     http://%WIFI_IP%:5173
)
if not "%ETH_IP%"=="" (
    echo   Ethernet:  http://%ETH_IP%:5173
)
echo.
echo ================================================
echo.
pause
