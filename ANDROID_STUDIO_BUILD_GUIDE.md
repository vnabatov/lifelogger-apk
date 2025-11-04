# 🔧 Android Studio APK Build Guide

## 📍 Step-by-Step Instructions

Since you have Android Studio installed but we need to set up the SDK properly, here are two approaches:

## Method 1: Use Android Studio GUI (EASIEST)

### Step 1: Open Android Studio
1. Launch Android Studio from: `H:\an st\bin\studio64.exe`
2. If this is first launch, it will ask to download SDK - **say YES**
3. Choose "Standard" installation to get all necessary components

### Step 2: Open Your Project
1. In Android Studio: **File → Open**
2. Navigate to: `C:\Users\mrBeer\projects\lifelogger\ui\android`
3. Click **OK** to open the project
4. Wait for Gradle sync to complete (bottom status bar)

### Step 3: Download SDK Components (if prompted)
- Android Studio will prompt to download missing SDK components
- Click **"Download"** for any missing items
- This includes: Android SDK, Build Tools, Platform Tools

### Step 4: Build APK
1. In Android Studio menu: **Build → Generate Signed Bundle/APK**
2. Select **APK** (not App Bundle)
3. Choose **Debug** for testing or **Release** for final version
4. Click **Create**

### Step 5: Find Your APK
After build completes, APK will be at:
```
C:\Users\mrBeer\projects\lifelogger\ui\android\app\build\outputs\apk\debug\app-debug.apk
```

## Method 2: Command Line Build

### Step 1: Set SDK Path
First, we need to find where Android Studio installed the SDK:

1. Open Android Studio
2. Go to: **File → Settings → Appearance & Behavior → System Settings → Android SDK**
3. Note the "Android SDK Location" (usually something like `C:\Users\mrBeer\AppData\Local\Android\Sdk`)

### Step 2: Update local.properties
Edit the file: `ui/android/local.properties` and set:
```
sdk.dir=C\\:\\Users\\mrBeer\\AppData\\Local\\Android\\Sdk
```
(Replace with your actual SDK path from Step 1)

### Step 3: Build via Command Line
```bash
cd /c/Users/mrBeer/projects/lifelogger/ui/android
./gradlew assembleDebug
```

## 🎯 Quick Start (Recommended)

Since Android Studio is installed, the easiest approach is:

1. **Launch:** `H:\an st\bin\studio64.exe`
2. **Open:** `C:\Users\mrBeer\projects\lifelogger\ui\android`
3. **Wait** for project to load and sync
4. **Click:** Build → Generate Signed Bundle/APK → APK → Debug → Create

## 🔍 After Building

Your APK will be at:
```
C:\Users\mrBeer\projects\lifelogger\ui\android\app\build\outputs\apk\debug\app-debug.apk
```

Use this command to verify:
```bash
find . -name "*.apk" -type f
```

## 📱 Install on Android

1. Copy the APK to your Android device
2. Enable "Unknown Sources" in Android settings
3. Tap the APK file to install
4. Enjoy your LifeLogger app!

## 🚨 Troubleshooting

**"SDK not found" error:**
- Open Android Studio first
- Let it download the SDK
- Check SDK path in Android Studio settings

**"Build failed" error:**
- Make sure internet connection is active (Gradle downloads dependencies)
- Try: File → Invalidate Caches and Restart in Android Studio

**Gradle sync issues:**
- Wait for all downloads to complete
- Restart Android Studio if needed

---

**Next Step:** Launch Android Studio and open your project! 🚀