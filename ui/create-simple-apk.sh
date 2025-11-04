#!/bin/bash

# Alternative APK Build Script - No Android Studio Required
# This creates a simple WebView APK wrapper

echo "🔧 Creating APK without Android Studio..."

# Create a simple Android project structure
PROJECT_DIR="lifelogger-apk"
PACKAGE_NAME="com.lifelogger.app"

# Clean up previous build
rm -rf "$PROJECT_DIR"

echo "📁 Creating project structure..."

# Create the basic structure
mkdir -p "$PROJECT_DIR/app/src/main/java/com/lifelogger/app"
mkdir -p "$PROJECT_DIR/app/src/main/res/layout"
mkdir -p "$PROJECT_DIR/app/src/main/res/values"
mkdir -p "$PROJECT_DIR/app/src/main/res/mipmap"
mkdir -p "$PROJECT_DIR/app/src/main/assets"

# Copy the web build
echo "📦 Copying web assets..."
cp -r build/* "$PROJECT_DIR/app/src/main/assets/"

# Create AndroidManifest.xml
cat > "$PROJECT_DIR/app/src/main/AndroidManifest.xml" << 'EOF'
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.lifelogger.app"
    android:versionCode="1"
    android:versionName="1.0">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="LifeLogger"
        android:theme="@style/AppTheme">
        
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:configChanges="orientation|screenSize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
EOF

# Create MainActivity.java
cat > "$PROJECT_DIR/app/src/main/java/com/lifelogger/app/MainActivity.java" << 'EOF'
package com.lifelogger.app;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity {
    private WebView webView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        
        webView = new WebView(this);
        setContentView(webView);
        
        WebSettings webSettings = webView.getSettings();
        webSettings.setJavaScriptEnabled(true);
        webSettings.setDomStorageEnabled(true);
        webSettings.setDatabaseEnabled(true);
        webSettings.setAllowFileAccess(true);
        webSettings.setAllowContentAccess(true);
        webSettings.setAllowFileAccessFromFileURLs(true);
        webSettings.setAllowUniversalAccessFromFileURLs(true);
        
        webView.setWebViewClient(new WebViewClient());
        webView.loadUrl("file:///android_asset/index.html");
    }

    @Override
    public void onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
EOF

# Create app theme
cat > "$PROJECT_DIR/app/src/main/res/values/styles.xml" << 'EOF'
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="android:Theme.Material.Light.NoActionBar">
        <item name="android:windowBackground">@android:color/white</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
    </style>
</resources>
EOF

# Create strings.xml
cat > "$PROJECT_DIR/app/src/main/res/values/strings.xml" << 'EOF'
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">LifeLogger</string>
</resources>
EOF

# Create activity_main.xml layout
cat > "$PROJECT_DIR/app/src/main/res/layout/activity_main.xml" << 'EOF'
<?xml version="1.0" encoding="utf-8"?>
<WebView xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/webview"
    android:layout_width="match_parent"
    android:layout_height="match_parent" />
EOF

# Create a simple launcher icon (using base64 encoded PNG)
cat > "$PROJECT_DIR/create_icon.py" << 'EOF'
import base64
from PIL import Image, ImageDraw

# Create a simple app icon
img = Image.new('RGB', (192, 192), color='#6cb2eb')
draw = ImageDraw.Draw(img)

# Draw a simple "L" for LifeLogger
draw.rectangle([30, 30, 70, 160], fill='white')
draw.rectangle([30, 120, 130, 160], fill='white')

img.save('app/src/main/res/mipmap/ic_launcher.png')
print("Icon created successfully")
EOF

# Try to create the icon
if command -v python3 &> /dev/null; then
    cd "$PROJECT_DIR"
    python3 create_icon.py 2>/dev/null || echo "Icon creation skipped"
    cd ..
else
    # Create a placeholder icon file
    echo "Creating placeholder icon..."
    touch "$PROJECT_DIR/app/src/main/res/mipmap/ic_launcher.png"
fi

# Create build.gradle for app
cat > "$PROJECT_DIR/app/build.gradle" << 'EOF'
apply plugin: 'com.android.application'

android {
    compileSdkVersion 33
    
    defaultConfig {
        applicationId "com.lifelogger.app"
        minSdkVersion 21
        targetSdkVersion 33
        versionCode 1
        versionName "1.0"
    }
    
    buildTypes {
        release {
            minifyEnabled false
        }
    }
}
EOF

# Create root build.gradle
cat > "$PROJECT_DIR/build.gradle" << 'EOF'
buildscript {
    repositories {
        google()
        mavenCentral()
    }
    dependencies {
        classpath 'com.android.tools.build:gradle:7.4.2'
    }
}

allprojects {
    repositories {
        google()
        mavenCentral()
    }
}
EOF

# Create gradle.properties
cat > "$PROJECT_DIR/gradle.properties" << 'EOF'
android.useAndroidX=true
android.enableJetifier=true
EOF

# Create settings.gradle
cat > "$PROJECT_DIR/settings.gradle" << 'EOF'
include ':app'
EOF

echo "✅ APK project created in: $PROJECT_DIR"
echo ""
echo "📱 To build the APK:"
echo "1. Install Android Studio and set up Android SDK"
echo "2. Open the '$PROJECT_DIR' folder in Android Studio"
echo "3. Build → Generate Signed Bundle/APK → APK"
echo ""
echo "🔄 Alternative: Use online APK builders:"
echo "- https://www.apk-builder.com/"
echo "- https://gonative.io/"
echo "- Upload the '$PROJECT_DIR' folder as a zip file"
echo ""
echo "📦 Your web app is ready for APK conversion!"