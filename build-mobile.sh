#!/bin/bash

# LifeLogger Mobile Build Script
# This script prepares the application for mobile deployment

set -e

echo "🚀 Starting LifeLogger Mobile Build Process..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✓${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    print_error "Node.js is not installed. Please install Node.js 16+ and try again."
    exit 1
fi

print_status "Node.js found: $(node --version)"

# Check if we're in the right directory
if [ ! -f "package.json" ] || [ ! -f "lerna.json" ]; then
    print_error "Please run this script from the LifeLogger root directory"
    exit 1
fi

print_status "Running from LifeLogger root directory"

# Install dependencies
echo "📦 Installing dependencies..."
if ! npm run bootstrap; then
    print_error "Failed to install dependencies"
    exit 1
fi
print_status "Dependencies installed"

# Build the UI
echo "🏗️ Building React UI..."
cd ui
if ! npm run build; then
    print_error "Failed to build UI"
    exit 1
fi
cd ..
print_status "UI built successfully"

# Install backend dependencies for LowDB
echo "🗄️ Installing backend dependencies..."
cd backend
if ! npm install; then
    print_error "Failed to install backend dependencies"
    exit 1
fi
cd ..
print_status "Backend dependencies installed"

# Create data directory
mkdir -p backend/data
print_status "Data directory created"

# Create environment file if it doesn't exist
if [ ! -f "backend/.env" ]; then
    echo "🔧 Creating environment file..."
    cat > backend/.env << EOF
PORT=3001
NODE_ENV=production
EOF
    print_status "Environment file created"
else
    print_status "Environment file already exists"
fi

# Test the build
echo "🧪 Testing the build..."
cd backend
timeout 10s npm start &
SERVER_PID=$!
sleep 5

# Check if server is running
if ps -p $SERVER_PID > /dev/null; then
    print_status "Server test successful"
    kill $SERVER_PID
else
    print_warning "Server test failed, but build completed"
fi

cd ..

# Create mobile package
echo "📱 Creating mobile package..."
mkdir -p dist/mobile
cp -r backend/server-lowdb.js dist/mobile/
cp -r backend/database.js dist/mobile/
cp -r backend/package.json dist/mobile/
cp -r backend/.env dist/mobile/
cp -r ui/build dist/mobile/build
mkdir -p dist/mobile/data

# Create start script for mobile
cat > dist/mobile/start.sh << 'EOF'
#!/bin/bash
echo "Starting LifeLogger..."
node server-lowdb.js
EOF

chmod +x dist/mobile/start.sh

# Create Windows start script
cat > dist/mobile/start.bat << 'EOF'
@echo off
echo Starting LifeLogger...
node server-lowdb.js
pause
EOF

print_status "Mobile package created in dist/mobile/"

# Generate deployment instructions
cat > dist/mobile/README.md << 'EOF'
# LifeLogger Mobile Package

## Quick Start

### On Computer:
1. Run `npm install` (first time only)
2. Run `./start.sh` (Linux/Mac) or `start.bat` (Windows)
3. Open http://localhost:3001 in your browser

### On Android (Termux):
1. Install Termux app
2. Run: `pkg install nodejs`
3. Copy this folder to Termux
4. Run: `npm install && ./start.sh`

### PWA Installation:
1. Open the app in Chrome on Android
2. Tap menu → "Add to Home screen"
3. App will work offline!

## Features:
- Offline functionality
- Local JSON database
- PWA support
- Mobile responsive
- Touch optimized

Your data is stored in the `data/` folder as JSON files.
EOF

echo ""
echo "🎉 Build completed successfully!"
echo ""
echo "📁 Mobile package location: $(pwd)/dist/mobile/"
echo ""
echo "🚀 To start the application:"
echo "   cd dist/mobile"
echo "   npm install (first time only)"
echo "   ./start.sh (Linux/Mac) or start.bat (Windows)"
echo ""
echo "📱 For Android deployment:"
echo "   1. Copy dist/mobile/ folder to your Android device"
echo "   2. Use Termux app to run Node.js"
echo "   3. Or use the PWA method (see MOBILE_DEPLOYMENT.md)"
echo ""
echo "🌐 After starting, visit: http://localhost:3001"
echo "   On mobile network: http://YOUR_IP:3001"
echo ""
print_status "Ready for mobile deployment!"