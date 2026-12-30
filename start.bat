@echo off
rem Doppelklick startet Rufname unter Windows.
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js fehlt. Installiere es von https://nodejs.org & pause & exit /b 1)
if not exist node_modules call npm ci --no-fund --no-audit || (pause & exit /b 1)
node server.js --open
pause
