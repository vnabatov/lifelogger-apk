#!/bin/bash

echo "🔧 Fixing Android Build Issues..."
echo "================================="

cd /c/Users/mrBeer/projects/lifelogger/ui/android

echo "🧹 Cleaning previous build artifacts..."
# Clean previous builds
./gradlew clean

echo "📱 Building Debug APK (more lenient)..."
# Build debug APK instead of release
./gradlew assembleDebug

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ DEBUG APK BUILD SUCCESSFUL!"
    echo ""
    echo "📍 Your APK is located at:"
    echo "   app/build/outputs/apk/debug/app-debug.apk"
    echo ""
    echo "🔍 Finding APK files:"
    find . -name "*.apk" -type f
    echo ""
    echo "📱 To install on Android device:"
    echo "1. Copy APK to your Android device"
    echo "2. Enable 'Unknown Sources' in Android settings"
    echo "3. Tap the APK file to install"
else
    echo ""
    echo "❌ Build failed. Let's try alternative solutions..."
    echo ""
    echo "🔄 Alternative fixes:"
    echo "1. In Android Studio: File → Invalidate Caches and Restart"
    echo "2. Try: Build → Clean Project, then Build → Rebuild Project"
    echo "3. Or try building only a debug APK from Android Studio GUI"
fi