@echo off
REM LifeLogger Mobile Build Script for Windows
REM This script prepares the application for mobile deployment

echo Starting LifeLogger Mobile Build Process...

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Error: Node.js is not installed. Please install Node.js 16+ and try again.
    pause
    exit /b 1
)

echo Node.js found: 
node --version

REM Check if we're in the right directory
if not exist "package.json" (
    echo Error: Please run this script from the LifeLogger root directory
    pause
    exit /b 1
)

if not exist "lerna.json" (
    echo Error: Please run this script from the LifeLogger root directory
    pause
    exit /b 1
)

echo Running from LifeLogger root directory

REM Install dependencies
echo Installing dependencies...
call npm run bootstrap
if %ERRORLEVEL% NEQ 0 (
    echo Failed to install dependencies
    pause
    exit /b 1
)
echo Dependencies installed

REM Build the UI
echo Building React UI...
cd ui
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo Failed to build UI
    pause
    exit /b 1
)
cd ..
echo UI built successfully

REM Install backend dependencies for LowDB
echo Installing backend dependencies...
cd backend
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo Failed to install backend dependencies
    pause
    exit /b 1
)
cd ..
echo Backend dependencies installed

REM Create data directory
if not exist "backend\data" mkdir backend\data
echo Data directory created

REM Create environment file if it doesn't exist
if not exist "backend\.env" (
    echo Creating environment file...
    echo PORT=3001> backend\.env
    echo NODE_ENV=production>> backend\.env
    echo Environment file created
) else (
    echo Environment file already exists
)

REM Create mobile package
echo Creating mobile package...
if not exist "dist\mobile" mkdir dist\mobile
copy backend\server-lowdb.js dist\mobile\ >nul
copy backend\database.js dist\mobile\ >nul
copy backend\package.json dist\mobile\ >nul
copy backend\.env dist\mobile\ >nul
xcopy ui\build dist\mobile\build\ /E /I /Q >nul
if not exist "dist\mobile\data" mkdir dist\mobile\data

REM Create start script for mobile
echo @echo off> dist\mobile\start.bat
echo echo Starting LifeLogger...>> dist\mobile\start.bat
echo node server-lowdb.js>> dist\mobile\start.bat
echo pause>> dist\mobile\start.bat

REM Create Linux start script
echo #!/bin/bash> dist\mobile\start.sh
echo echo "Starting LifeLogger...">> dist\mobile\start.sh
echo node server-lowdb.js>> dist\mobile\start.sh

REM Generate deployment instructions
echo # LifeLogger Mobile Package> dist\mobile\README.md
echo.>> dist\mobile\README.md
echo ## Quick Start>> dist\mobile\README.md
echo.>> dist\mobile\README.md
echo ### On Computer:>> dist\mobile\README.md
echo 1. Run `npm install` (first time only)>> dist\mobile\README.md
echo 2. Run `start.bat` (Windows) or `./start.sh` (Linux/Mac)>> dist\mobile\README.md
echo 3. Open http://localhost:3001 in your browser>> dist\mobile\README.md
echo.>> dist\mobile\README.md
echo ### On Android (Termux):>> dist\mobile\README.md
echo 1. Install Termux app>> dist\mobile\README.md
echo 2. Run: `pkg install nodejs`>> dist\mobile\README.md
echo 3. Copy this folder to Termux>> dist\mobile\README.md
echo 4. Run: `npm install ^&^& ./start.sh`>> dist\mobile\README.md
echo.>> dist\mobile\README.md
echo ### PWA Installation:>> dist\mobile\README.md
echo 1. Open the app in Chrome on Android>> dist\mobile\README.md
echo 2. Tap menu - "Add to Home screen">> dist\mobile\README.md
echo 3. App will work offline!>> dist\mobile\README.md
echo.>> dist\mobile\README.md
echo Your data is stored in the `data/` folder as JSON files.>> dist\mobile\README.md

echo.
echo Build completed successfully!
echo.
echo Mobile package location: %CD%\dist\mobile\
echo.
echo To start the application:
echo    cd dist\mobile
echo    npm install (first time only)
echo    start.bat
echo.
echo For Android deployment:
echo    1. Copy dist\mobile\ folder to your Android device
echo    2. Use Termux app to run Node.js
echo    3. Or use the PWA method (see MOBILE_DEPLOYMENT.md)
echo.
echo After starting, visit: http://localhost:3001
echo On mobile network: http://YOUR_IP:3001
echo.
echo Ready for mobile deployment!
pause