#!/bin/bash

echo "🔑 Creating Android Keystore for APK Signing"
echo "============================================="

# Create keystore directory
mkdir -p keystores
cd keystores

echo "📝 Creating keystore with the following details:"
echo "   Keystore name: lifelogger-release-key.keystore"
echo "   Alias: lifelogger"
echo "   Validity: 25 years"
echo ""

# Generate keystore
keytool -genkey -v \
    -keystore lifelogger-release-key.keystore \
    -alias lifelogger \
    -keyalg RSA \
    -keysize 2048 \
    -validity 9125 \
    -storepass lifelogger123 \
    -keypass lifelogger123 \
    -dname "CN=LifeLogger, OU=Development, O=LifeLogger App, L=City, S=State, C=US"

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Keystore created successfully!"
    echo ""
    echo "📍 Keystore location:"
    echo "   $(pwd)/lifelogger-release-key.keystore"
    echo ""
    echo "🔐 Keystore details:"
    echo "   Store Password: lifelogger123"
    echo "   Key Alias: lifelogger"
    echo "   Key Password: lifelogger123"
    echo ""
    echo "⚠️  IMPORTANT: Keep these passwords safe!"
    echo "   You'll need them for future app updates."
else
    echo "❌ Failed to create keystore. Make sure Java is installed."
fi

cd ..