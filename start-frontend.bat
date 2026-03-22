@echo off
REM Script Sensei - Frontend Server Startup (Windows)
REM This script starts the React development server on port 3000

echo.
echo ╔═══════════════════════════════════════════════════════════╗
echo ║     Script Sensei - Frontend Server Startup               ║
echo ╚═══════════════════════════════════════════════════════════╝
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Error: Node.js is not installed or not in PATH
    echo Please install Node.js 14+ from https://nodejs.org
    pause
    exit /b 1
)

REM Check if npm is installed
npm --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Error: npm is not installed or not in PATH
    pause
    exit /b 1
)

REM Check if node_modules exists
if not exist node_modules (
    echo 📥 Installing npm dependencies...
    call npm install
)

REM Check if .env file exists
if not exist .env (
    echo 📝 Creating .env file...
    (
        echo REACT_APP_API_URL=http://localhost:5000/api
    ) > .env
)

REM Start the React development server
echo.
echo ✅ Starting React development server...
echo 🌐 App will be available at http://localhost:3000
echo 📌 Press Ctrl+C to stop the server
echo.

call npm start

pause
