@echo off
start "Backend" cmd /k "cd /d %~dp0apps\api && npm run start:dev"
start "Frontend" cmd /k "cd /d %~dp0apps\web && npm run dev"
timeout /t 10 >nul
start http://localhost:5173
