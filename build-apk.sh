#!/bin/bash

# LifeLogger APK Build Script
# This script builds the React app, syncs with Capacitor, and creates an Android APK

set -e  # Exit on any error

echo "🚀 Starting LifeLogger APK Build Process..."
echo "=================================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_step() {
    echo -e "${BLUE}📦 $1${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check if we're in the right directory
if [ ! -f "package.json" ] || [ ! -d "ui" ]; then
    print_error "Please run this script from the lifelogger project root directory"
    exit 1
fi

# Step 1: Install dependencies if needed
print_step "Checking and installing dependencies..."
cd ui
if [ ! -d "node_modules" ]; then
    print_warning "Node modules not found, installing..."
    npm install
else
    print_success "Dependencies already installed"
fi

# Step 2: Build the React application
print_step "Building React application..."
npm run build

if [ $? -eq 0 ]; then
    print_success "React build completed successfully"
else
    print_error "React build failed"
    exit 1
fi

# Step 3: Sync with Capacitor Android
print_step "Syncing web assets with Capacitor Android..."
npx cap sync android

if [ $? -eq 0 ]; then
    print_success "Capacitor sync completed successfully"
else
    print_error "Capacitor sync failed"
    exit 1
fi

# Step 4: Build Android APK
print_step "Building Android APK..."
cd android
./gradlew assembleDebug

if [ $? -eq 0 ]; then
    print_success "Android APK build completed successfully"
else
    print_error "Android APK build failed"
    exit 1
fi

# Step 5: Show APK location and size
APK_PATH="./app/build/outputs/apk/debug/app-debug.apk"
if [ -f "$APK_PATH" ]; then
    APK_SIZE=$(ls -lh "$APK_PATH" | awk '{print $5}')
    print_success "APK created successfully!"
    echo ""
    echo "📱 APK Details:"
    echo "   Location: $(pwd)/$APK_PATH"
    echo "   Size: $APK_SIZE"
    echo ""
    
    # Copy APK to project root for easy access
    cd ../..
    cp "ui/android/app/build/outputs/apk/debug/app-debug.apk" "./lifelogger-$(date +%Y%m%d-%H%M%S).apk"
    COPIED_APK="./lifelogger-$(date +%Y%m%d-%H%M%S).apk"
    print_success "APK copied to project root: $COPIED_APK"
    
    echo ""
    echo "🎉 Build completed successfully!"
    echo "=================================================="
    echo "📲 To install on your Android device:"
    echo "   1. Enable 'Unknown sources' in Android settings"
    echo "   2. Transfer the APK file to your device"
    echo "   3. Tap the APK file to install"
    echo ""
    echo "🐛 For debugging, you can also run:"
    echo "   adb install $COPIED_APK"
    echo ""
else
    print_error "APK file not found at expected location"
    exit 1
fi