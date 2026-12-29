@echo off
title R15quiz Local Server
cd /d "%~dp0"
if not exist node_modules (
  echo First setup: installing the required packages...
  echo This step needs internet once. The quiz itself works offline afterward.
  call npm install
  if errorlevel 1 (
    echo.
    echo Installation failed. Check that Node.js is installed and try again.
    pause
    exit /b 1
  )
)
echo.
echo Starting R15quiz...
echo Keep this window open while your class is playing.
echo.
node server.js
pause
