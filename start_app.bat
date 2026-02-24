@echo off
echo ===================================================
echo   Smart Purchase Assistant - Startup Script
echo ===================================================

echo.
echo [1/3] Starting Backend Server (Port 3000)...
start "Smart Purchase Backend" cmd /k "cd backend && npm start"

echo.
echo [2/3] Starting Frontend Server (Vite Port 5173)...
start "Smart Purchase Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo Waiting 8 seconds for servers to initialize...
timeout /t 8 /nobreak >nul

echo.
echo [3/3] Opening Application in Browser...
start http://localhost:5173

echo.
echo ✅ Application Started!
echo    - Backend: http://localhost:3000
echo    - Frontend: http://localhost:5173
echo.
pause
