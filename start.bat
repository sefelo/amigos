@echo off
title Amigos POS
cd /d "%~dp0"
setlocal enabledelayedexpansion

set "PACKAGED_APP=release\Amigos POS Setup.exe"
set "UNPACKED_APP=release\win-unpacked\Amigos POS.exe"

if exist "%UNPACKED_APP%" (
  echo Starting packaged Amigos POS...
  start "" "%UNPACKED_APP%"
  exit /b 0
)

for %%F in ("%PACKAGED_APP%") do if exist "%%~fF" (
  echo Opening installer...
  start "" "%%~fF"
  exit /b 0
)

if not exist "node_modules" (
  echo Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo Failed to install dependencies.
    pause
    exit /b 1
  )
)

echo Starting Amigos POS in development mode...
call npm run electron:dev
