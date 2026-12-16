@echo off
cd /d "%~dp0"
node src\server.mjs --lab --recorded --open
if errorlevel 1 pause
