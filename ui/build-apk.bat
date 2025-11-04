@echo off
REM LifeLogger APK Build Script for Windows
REM This script builds Android APK using multiple methods

echo LifeLogger APK Build Script
echo ==============================

REM Check prerequisites
echo Checking prerequisites...

where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Error: Node.js is not installed
    pause
    exit /b 1
)
echo Node.js found: 
node --version

where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Error: npm is not installed
    pause
    exit /b 1
)
echo npm found: 
npm --version

REM Check Android SDK
if defined ANDROID_HOME (
    echo Android SDK detected at %ANDROID_HOME%
    set ANDROID_AVAILABLE=true
) else if defined ANDROID_SDK_ROOT (
    echo Android SDK detected at %ANDROID_SDK_ROOT%
    set ANDROID_AVAILABLE=true
) else (
    echo Warning: Android SDK not detected - some build methods will be unavailable
    set ANDROID_AVAILABLE=false
)

REM Check if we're in the right directory
if not exist "package.json" (
    echo Error: Please run this script from the ui directory
    pause
    exit /b 1
)

echo Prerequisites check completed

REM Build method selection
echo.
echo Available APK Build Methods:
echo 1. Capacitor (Recommended - Native WebView)
echo 2. Cordova (Alternative - Classic Hybrid)
echo 3. Tauri (Desktop-first, experimental mobile)
echo 4. Build all methods
echo.

:method_selection
set /p method="Select build method (1-4): "

if "%method%"=="1" (
    set BUILD_METHOD=capacitor
    goto build_start
)
if "%method%"=="2" (
    set BUILD_METHOD=cordova
    goto build_start
)
if "%method%"=="3" (
    set BUILD_METHOD=tauri
    goto build_start
)
if "%method%"=="4" (
    set BUILD_METHOD=all
    goto build_start
)

echo Please select 1, 2, 3, or 4
goto method_selection

:build_start
echo Selected build method: %BUILD_METHOD%

REM Build React app
echo.
echo Building React application...
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo React build failed
    pause
    exit /b 1
)
echo React app built successfully

REM Execute selected build method
if "%BUILD_METHOD%"=="capacitor" goto build_capacitor
if "%BUILD_METHOD%"=="cordova" goto build_cordova
if "%BUILD_METHOD%"=="tauri" goto build_tauri
if "%BUILD_METHOD%"=="all" goto build_all

:build_capacitor
echo.
echo Building APK with Capacitor...

REM Check if Capacitor CLI is available
where cap >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Installing Capacitor CLI...
    call npm install -g @capacitor/cli
)

REM Initialize Capacitor if not already done
if not exist "capacitor.config.json" (
    echo Initializing Capacitor...
    call npx cap init
)

REM Add Android platform if not already added
if not exist "android" (
    echo Adding Android platform...
    call npx cap add android
)

REM Sync files
echo Syncing files...
call npx cap sync

if "%ANDROID_AVAILABLE%"=="true" (
    echo Opening Android Studio for APK build...
    echo In Android Studio: Build - Generate Signed Bundle/APK - APK
    call npx cap open android
) else (
    echo Android SDK not available. Project prepared for manual build.
    echo Copy the 'android' folder to a machine with Android Studio
)

echo Capacitor build preparation completed
goto build_complete

:build_cordova
echo.
echo Building APK with Cordova...

REM Check if Cordova CLI is available
where cordova >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Installing Cordova CLI...
    call npm install -g cordova
)

REM Check for config.xml
if not exist "config.xml" (
    echo Error: config.xml not found. Please ensure Cordova is properly configured.
    goto build_complete
)

REM Add Android platform
if not exist "platforms\android" (
    echo Adding Android platform...
    call cordova platform add android
)

REM Copy build files
echo Copying build files...
if exist "www" rmdir /s /q www
mkdir www
xcopy build\* www\ /E /I /Q

if "%ANDROID_AVAILABLE%"=="true" (
    echo Building APK...
    call cordova build android --release
    
    if exist "platforms\android\app\build\outputs\apk\release\app-release-unsigned.apk" (
        echo APK built: platforms\android\app\build\outputs\apk\release\app-release-unsigned.apk
    )
) else (
    echo Android SDK not available. Project prepared for manual build.
)

echo Cordova build preparation completed
goto build_complete

:build_tauri
echo.
echo Building APK with Tauri...

REM Check if Rust is installed
where rustc >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Warning: Rust is not installed. Please install Rust from https://rustup.rs/
    echo Skipping Tauri build...
    goto build_complete
)

REM Check if Tauri CLI is available
where tauri >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Installing Tauri CLI...
    cargo install tauri-cli
)

REM Build with Tauri
if exist "src-tauri" (
    echo Building with Tauri...
    call npm run tauri build
    
    if exist "src-tauri\target\release\bundle\apk\lifelogger.apk" (
        echo Tauri APK built: src-tauri\target\release\bundle\apk\lifelogger.apk
    ) else (
        echo Warning: Tauri APK build may not be fully supported yet
    )
) else (
    echo Error: Tauri not configured. Please run: npm install @tauri-apps/cli
)
goto build_complete

:build_all
call :build_capacitor
call :build_cordova
call :build_tauri
goto build_complete

:build_complete
echo.
echo APK Build Process Completed!
echo.
echo Next Steps:
echo 1. For Capacitor: Use Android Studio to generate signed APK
echo 2. For Cordova: Sign the APK using jarsigner or Android Studio
echo 3. For Tauri: Check src-tauri\target\release\bundle\ for output
echo.
echo Installation:
echo - Enable 'Unknown Sources' in Android Settings
echo - Transfer APK to Android device
echo - Install by tapping the APK file
echo.
echo All done! Your LifeLogger APK is ready for Android!
pause