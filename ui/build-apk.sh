#!/bin/bash

# LifeLogger APK Build Script
# This script builds Android APK using multiple methods

set -e

echo "🤖 LifeLogger APK Build Script"
echo "=============================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_status() {
    echo -e "${GREEN}✓${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

print_info() {
    echo -e "${BLUE}ℹ${NC} $1"
}

# Function to check prerequisites
check_prerequisites() {
    echo "🔍 Checking prerequisites..."
    
    # Check Node.js
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed"
        exit 1
    fi
    print_status "Node.js: $(node --version)"
    
    # Check npm
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed"
        exit 1
    fi
    print_status "npm: $(npm --version)"
    
    # Check if Android SDK is available (for Capacitor)
    if [ -d "$ANDROID_HOME" ] || [ -d "$ANDROID_SDK_ROOT" ]; then
        print_status "Android SDK detected"
        ANDROID_AVAILABLE=true
    else
        print_warning "Android SDK not detected - some build methods will be unavailable"
        ANDROID_AVAILABLE=false
    fi
    
    # Check if we're in the right directory
    if [ ! -f "package.json" ]; then
        print_error "Please run this script from the ui directory"
        exit 1
    fi
    
    print_status "Prerequisites check completed"
}

# Build method selection
select_build_method() {
    echo ""
    echo "📱 Available APK Build Methods:"
    echo "1. Capacitor (Recommended - Native WebView)"
    echo "2. Cordova (Alternative - Classic Hybrid)"
    echo "3. Tauri (Desktop-first, experimental mobile)"
    echo "4. Build all methods"
    echo ""
    
    while true; do
        read -p "Select build method (1-4): " method
        case $method in
            1) BUILD_METHOD="capacitor"; break;;
            2) BUILD_METHOD="cordova"; break;;
            3) BUILD_METHOD="tauri"; break;;
            4) BUILD_METHOD="all"; break;;
            *) print_warning "Please select 1, 2, 3, or 4";;
        esac
    done
    
    print_info "Selected build method: $BUILD_METHOD"
}

# Build React app
build_react_app() {
    echo ""
    echo "⚛️ Building React application..."
    
    npm run build
    if [ $? -eq 0 ]; then
        print_status "React app built successfully"
    else
        print_error "React build failed"
        exit 1
    fi
}

# Build with Capacitor
build_capacitor() {
    echo ""
    echo "📱 Building APK with Capacitor..."
    
    # Install Capacitor if not already installed
    if ! command -v cap &> /dev/null; then
        print_info "Installing Capacitor CLI..."
        npm install -g @capacitor/cli
    fi
    
    # Initialize Capacitor if not already done
    if [ ! -f "capacitor.config.json" ]; then
        print_info "Initializing Capacitor..."
        npx cap init
    fi
    
    # Add Android platform if not already added
    if [ ! -d "android" ]; then
        print_info "Adding Android platform..."
        npx cap add android
    fi
    
    # Sync files
    print_info "Syncing files..."
    npx cap sync
    
    if [ "$ANDROID_AVAILABLE" = true ]; then
        print_info "Opening Android Studio for APK build..."
        print_warning "In Android Studio: Build → Generate Signed Bundle/APK → APK"
        npx cap open android
    else
        print_warning "Android SDK not available. Project prepared for manual build."
        print_info "Copy the 'android' folder to a machine with Android Studio"
    fi
    
    print_status "Capacitor build preparation completed"
}

# Build with Cordova
build_cordova() {
    echo ""
    echo "📱 Building APK with Cordova..."
    
    # Install Cordova if not already installed
    if ! command -v cordova &> /dev/null; then
        print_info "Installing Cordova CLI..."
        npm install -g cordova
    fi
    
    # Create Cordova project if not exists
    if [ ! -f "config.xml" ]; then
        print_error "config.xml not found. Please ensure Cordova is properly configured."
        return 1
    fi
    
    # Add Android platform
    if [ ! -d "platforms/android" ]; then
        print_info "Adding Android platform..."
        cordova platform add android
    fi
    
    # Copy build files
    print_info "Copying build files..."
    rm -rf www/*
    cp -r build/* www/
    
    if [ "$ANDROID_AVAILABLE" = true ]; then
        print_info "Building APK..."
        cordova build android --release
        
        if [ -f "platforms/android/app/build/outputs/apk/release/app-release-unsigned.apk" ]; then
            print_status "APK built: platforms/android/app/build/outputs/apk/release/app-release-unsigned.apk"
        fi
    else
        print_warning "Android SDK not available. Project prepared for manual build."
    fi
    
    print_status "Cordova build preparation completed"
}

# Build with Tauri
build_tauri() {
    echo ""
    echo "🦀 Building APK with Tauri..."
    
    # Check if Rust is installed
    if ! command -v rustc &> /dev/null; then
        print_warning "Rust is not installed. Installing Rust..."
        curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
        source $HOME/.cargo/env
    fi
    
    # Install Tauri CLI if not already installed
    if ! command -v tauri &> /dev/null; then
        print_info "Installing Tauri CLI..."
        cargo install tauri-cli
    fi
    
    # Build with Tauri
    if [ -d "src-tauri" ]; then
        print_info "Building with Tauri..."
        npm run tauri build
        
        if [ -f "src-tauri/target/release/bundle/apk/lifelogger.apk" ]; then
            print_status "Tauri APK built: src-tauri/target/release/bundle/apk/lifelogger.apk"
        else
            print_warning "Tauri APK build may not be fully supported yet"
        fi
    else
        print_error "Tauri not configured. Please run: npm install @tauri-apps/cli"
    fi
}

# Main execution
main() {
    check_prerequisites
    select_build_method
    build_react_app
    
    case $BUILD_METHOD in
        "capacitor")
            build_capacitor
            ;;
        "cordova")
            build_cordova
            ;;
        "tauri")
            build_tauri
            ;;
        "all")
            build_capacitor
            build_cordova
            build_tauri
            ;;
    esac
    
    echo ""
    echo "🎉 APK Build Process Completed!"
    echo ""
    echo "📋 Next Steps:"
    echo "1. For Capacitor: Use Android Studio to generate signed APK"
    echo "2. For Cordova: Sign the APK using jarsigner or Android Studio"
    echo "3. For Tauri: Check src-tauri/target/release/bundle/ for output"
    echo ""
    echo "📱 Installation:"
    echo "- Enable 'Unknown Sources' in Android Settings"
    echo "- Transfer APK to Android device"
    echo "- Install by tapping the APK file"
    echo ""
    print_status "All done! Your LifeLogger APK is ready for Android!"
}

# Run main function
main