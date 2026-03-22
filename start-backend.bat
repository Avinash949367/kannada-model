@echo off
REM Script Sensei - Backend Server Startup (Windows)
REM This script starts the Flask server on port 5000

echo.
echo ╔═══════════════════════════════════════════════════════════╗
echo ║     Script Sensei - Backend Server Startup                ║
echo ╚═══════════════════════════════════════════════════════════╝
echo.

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Error: Python is not installed or not in PATH
    echo Please install Python 3.8+ from https://www.python.org
    pause
    exit /b 1
)

REM Navigate to backend directory
cd backend

REM Check if virtual environment exists
if not exist venv (
    echo 📦 Creating virtual environment...
    python -m venv venv
)

REM Activate virtual environment
echo 🔧 Activating virtual environment...
call venv\Scripts\activate.bat

REM Check if requirements are installed
pip show flask >nul 2>&1
if errorlevel 1 (
    echo 📥 Installing required dependencies...
    pip install -r requirements.txt
)

REM Start the Flask server
echo.
echo ✅ Starting Flask server...
echo 🌐 Server will be available at http://localhost:5000
echo 📌 Press Ctrl+C to stop the server
echo.

python app.py

pause
