@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 24 or later first. Then reopen this launcher.
  pause
  exit /b 1
)
echo Starting ArenaPass. Keep this window open while using the website.
echo Save the first owner password somewhere private.
set ARENA_MANUAL_TEST=1
node server.js --open
if errorlevel 1 echo Startup stopped. Check the message above.
pause
