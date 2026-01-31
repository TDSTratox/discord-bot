@echo off
title FiveM Discord Bot
cd /d "%~dp0"

echo ==========================================
echo  🤖 FiveM Discord Bot - START
echo ==========================================
echo.

node src/index.js

echo.
echo ❌ Le bot s'est arrêté.
echo Appuyez sur une touche pour fermer...
pause >nul
