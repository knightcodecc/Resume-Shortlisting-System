@echo off
echo ========================================
echo Starting Resume Shortlisting System
echo ========================================
echo.

REM Start backend in a new window
echo Starting Backend Server...
start "Resume Shortlisting - Backend" cmd /k "cd backend && if not exist venv python -m venv venv && call venv\Scripts\activate.bat && if not exist uploads mkdir uploads && pip install -q -r requirements.txt 2>nul && python app.py"

REM Wait a moment for backend to start
timeout /t 3 /nobreak >nul

REM Start frontend in a new window
echo Starting Frontend Server...
start "Resume Shortlisting - Frontend" cmd /k "cd frontend && if not exist node_modules call npm install && npm run dev"

echo.
echo ========================================
echo Both servers are starting...
echo Backend: http://localhost:8000
echo Frontend: http://localhost:3000
echo ========================================
echo.
echo Close the command windows to stop the servers.
pause

