@echo off
setlocal
cd /d "%~dp0"
"runtime\node\win-x64\node.exe" "app\backend\launcher.mjs"
if errorlevel 1 (
  echo.
  echo La aplicacion no pudo iniciarse. Revisá data\logs\server.log.
  pause
)
