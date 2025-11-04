# LifeLogger APK Build Guide

## Overview
This guide provides multiple methods to build your LifeLogger React app into an Android APK file. Choose the method that best fits your needs and technical setup.

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ installed
- Android Studio (recommended) or Android SDK
- For some methods: Java JDK 8+

### Simple APK Build
```bash
# Navigate to the UI directory
cd ui

# Run the automated build script
./build-apk.sh          # Linux/Mac
build-apk.bat           # Windows

# Follow the interactive prompts
```

## 📱 Build Methods Comparison

| Method | Complexity | APK Size | Performance | Offline Support | Recommended For |
|--------|------------|----------|-------------|-----------------|-----------------|
| **Capacitor** | Medium | ~15MB | Excellent | Full | Most users |
| **Cordova** | Medium | ~12MB | Good | Full | Legacy projects |
| **Tauri** | High | ~8MB | Excellent | Full | Advanced users |
| **PWA** | Low | N/A | Good | Partial | Quick deployment |

## Method 1: Capacitor (Recommended)

### Why Capacitor?
- Modern approach to hybrid apps
- Excellent performance with native WebView
- Easy native plugin integration
- Active development and support

### Step-by-Step Build

1. **Install Capacitor dependencies:**
   ```bash
   cd ui
   npm install
   ```

2. **Build the React app:**
   ```bash
   npm run build
   ```

3. **Initialize Capacitor (first time only):**
   ```bash
   npx cap init
   # App name: LifeLogger
   # App ID: com.lifelogger.app
   ```

4. **Add Android platform:**
   ```bash
   npx cap add android
   ```

5. **Sync files:**
   ```bash
   npx cap sync
   ```

6. **Open in Android Studio:**
   ```bash
   npx cap open android
   ```

7. **Build APK in Android Studio:**
   - Build → Generate Signed Bundle/APK
   - Choose APK
   - Create or select signing key
   - Build Release APK

### Capacitor Features Included
- Native file system access
- Splash screen
- Status bar control
- App state management
- Haptic feedback
- Local notifications

## Method 2: Cordova

### Step-by-Step Build

1. **Install Cordova:**
   ```bash
   npm install -g cordova
   ```

2. **Build React app:**
   ```bash
   npm run build
   ```

3. **Add Android platform:**
   ```bash
   cordova platform add android
   ```

4. **Copy build files:**
   ```bash
   rm -rf www/*
   cp -r build/* www/
   ```

5. **Build APK:**
   ```bash
   cordova build android --release
   ```

6. **Sign APK:**
   ```bash
   # Generate keystore (first time only)
   keytool -genkey -v -keystore lifelogger-release-key.keystore -alias lifelogger -keyalg RSA -keysize 2048 -validity 10000
   
   # Sign APK
   jarsigner -verbose -sigalg SHA1withRSA -digestalg SHA1 -keystore lifelogger-release-key.keystore platforms/android/app/build/outputs/apk/release/app-release-unsigned.apk lifelogger
   ```

## Method 3: Tauri (Experimental)

### Prerequisites
- Rust installed: https://rustup.rs/
- Tauri CLI: `cargo install tauri-cli`

### Step-by-Step Build

1. **Install Tauri dependencies:**
   ```bash
   npm install @tauri-apps/cli @tauri-apps/api
   ```

2. **Initialize Tauri:**
   ```bash
   npm run tauri init
   ```

3. **Build:**
   ```bash
   npm run tauri build
   ```

Note: Tauri mobile support is experimental. Check Tauri documentation for latest mobile build capabilities.

## 🔧 Configuration Files

### Capacitor Configuration (`capacitor.config.json`)
```json
{
  "appId": "com.lifelogger.app",
  "appName": "LifeLogger",
  "webDir": "build",
  "server": {
    "androidScheme": "https"
  }
}
```

### Cordova Configuration (`config.xml`)
- Pre-configured for LifeLogger
- Includes necessary plugins
- Optimized for Android

## 📦 Database Integration

### Hybrid Database Strategy
The APK includes a hybrid database system:

1. **Native Mode**: Uses device file system via Capacitor/Cordova
2. **Browser Mode**: Falls back to API calls when running in browser
3. **Automatic Detection**: App detects environment and uses appropriate method

### Data Storage Locations
- **Capacitor**: App's private directory
- **Cordova**: App's documents directory
- **Format**: JSON files compatible with LowDB

## 🔐 Signing and Distribution

### Debug APK (Development)
- Built automatically during development
- Can be installed on any device with "Unknown Sources" enabled
- Not suitable for distribution

### Release APK (Production)
1. **Generate Keystore:**
   ```bash
   keytool -genkey -v -keystore my-release-key.keystore -alias my-key-alias -keyalg RSA -keysize 2048 -validity 10000
   ```

2. **Configure Signing in Android Studio:**
   - Build → Generate Signed Bundle/APK
   - Follow the wizard to create signed APK

3. **Store Keystore Safely:**
   - Keep keystore file secure
   - Remember passwords
   - Needed for all future updates

## 📱 Installation Guide

### Prerequisites on Android Device
1. Enable "Unknown Sources" or "Install Unknown Apps"
   - Settings → Security → Unknown Sources (older Android)
   - Settings → Apps → Special Access → Install Unknown Apps (newer Android)

### Installation Steps
1. Transfer APK to Android device (USB, email, cloud storage)
2. Tap the APK file in file manager
3. Follow installation prompts
4. Grant necessary permissions

### Permissions Required
- Storage access (for database files)
- Network access (for optional cloud sync)

## 🚨 Troubleshooting

### Common Issues

**Build Fails with "Android SDK not found"**
- Install Android Studio
- Set ANDROID_HOME environment variable
- Add SDK tools to PATH

**APK Installation Fails**
- Enable "Unknown Sources"
- Check APK wasn't corrupted during transfer
- Ensure device has enough storage

**App Crashes on Startup**
- Check device Android version compatibility
- Verify all permissions are granted
- Check device logs: `adb logcat`

**Database Issues**
- App automatically creates database on first run
- Check file permissions in app settings
- Data stored in app's private directory

### Debug Commands
```bash
# Check connected devices
adb devices

# View app logs
adb logcat | grep LifeLogger

# Install APK via ADB
adb install app-release.apk

# Uninstall app
adb uninstall com.lifelogger.app
```

## 🔄 Updates and Maintenance

### Updating the App
1. Build new APK with incremented version number
2. Users must manually install new APK
3. Data is preserved during updates (same signing key required)

### Data Migration
- Data automatically migrates between versions
- Backup feature available in app settings
- Export/import functionality for data transfer

## 🌟 Advanced Features

### Offline Functionality
- Complete offline operation
- Local database storage
- Sync capability when online

### Performance Optimizations
- Lazy loading components
- Efficient data caching
- Optimized bundle size

### Security Features
- Local data encryption option
- Secure keystore integration
- No cloud dependencies required

## 📊 APK Details

### Size Breakdown
- **Base App**: ~5MB
- **React Runtime**: ~3MB
- **Native Wrapper**: ~2MB
- **Assets**: ~1MB
- **Total**: ~11-15MB

### Supported Android Versions
- Minimum: Android 5.0 (API 21)
- Target: Android 13 (API 33)
- Recommended: Android 8.0+ for best performance

## 🎯 Next Steps

1. **Choose your build method** based on technical requirements
2. **Run the build script** for automated setup
3. **Test on real device** before distribution
4. **Set up signing** for production releases
5. **Consider Google Play Store** for wider distribution

---

**Need Help?** 
- Check the build logs for specific error messages
- Ensure all prerequisites are installed
- Try the automated build script first
- For complex issues, use the manual build steps

Your LifeLogger app is now ready to run natively on Android devices with full offline capability!