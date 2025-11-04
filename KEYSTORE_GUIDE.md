# 🔑 Android APK Keystore Guide

## 🎯 Quick Answer: Keystore Paths

### For Debug APK (EASIEST - No keystore needed):
```
In Android Studio:
Build → Generate Signed Bundle/APK → APK → Create Debug APK
```
**No keystore required for debug builds!**

### For Release APK (Production):
You have several options for keystore path:

## Option 1: Let Android Studio Create It (RECOMMENDED)

1. In Android Studio: **Build → Generate Signed Bundle/APK**
2. Select **APK**
3. Click **"Create new..."** for keystore
4. Fill in details:
   ```
   Key store path: C:\Users\mrBeer\projects\lifelogger\ui\keystores\lifelogger-key.jks
   Password: lifelogger123
   Key alias: lifelogger
   Key password: lifelogger123
   
   Certificate details:
   First and Last Name: LifeLogger
   Organizational Unit: Development
   Organization: LifeLogger App
   City: Your City
   State: Your State
   Country Code: US
   ```

## Option 2: Use Pre-configured Path

I've set up the project to use this keystore path:
```
C:\Users\mrBeer\projects\lifelogger\ui\keystores\lifelogger-release-key.keystore
```

**Keystore Details:**
- Store Password: `lifelogger123`
- Key Alias: `lifelogger`
- Key Password: `lifelogger123`

## Option 3: Manual Keystore Creation

If you have Java installed, run this command:
```bash
# Create keystores directory
mkdir -p C:\Users\mrBeer\projects\lifelogger\ui\keystores

# Generate keystore (if keytool is available)
keytool -genkey -v -keystore C:\Users\mrBeer\projects\lifelogger\ui\keystores\lifelogger-key.jks -alias lifelogger -keyalg RSA -keysize 2048 -validity 9125
```

## 🚀 EASIEST APPROACH: Debug APK

**For testing your app, just build a debug APK:**

1. In Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**
2. No keystore needed!
3. APK location: `android/app/build/outputs/apk/debug/app-debug.apk`

## 🏪 For Play Store (Release APK):

1. **Build → Generate Signed Bundle/APK**
2. Choose **APK**
3. **Create new keystore** (Android Studio will guide you)
4. **Remember the passwords!** (needed for future updates)

## 📍 Keystore File Locations

Once created, your keystore will be at:
```
C:\Users\mrBeer\projects\lifelogger\ui\keystores\lifelogger-key.jks
```

## ⚠️ Important Notes

- **Debug APKs**: No keystore needed, perfect for testing
- **Release APKs**: Need keystore for distribution
- **Keep keystore safe**: Required for all future app updates
- **Remember passwords**: You can't recover them if lost

## 🎯 Recommended Next Steps

1. **Start with Debug APK** (no keystore needed)
2. **Test on your device**
3. **Create Release APK later** when ready for distribution

---

**TL;DR: For testing, use Debug APK (no keystore). For distribution, let Android Studio create the keystore for you!**