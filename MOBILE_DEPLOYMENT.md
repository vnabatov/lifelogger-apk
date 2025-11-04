# LifeLogger Mobile Deployment Guide

## Overview
This guide helps you deploy LifeLogger as a mobile-ready application on Android devices using Progressive Web App (PWA) technology with LowDB for offline storage.

## Prerequisites
- Android device with Chrome browser
- Node.js 16+ installed on your development machine
- Optional: Termux app for running Node.js directly on Android

## Method 1: PWA Deployment (Recommended)

### Step 1: Build the Application
```bash
# Install dependencies
cd lifelogger
npm run bootstrap

# Build the UI
cd ui
npm run build

# Install LowDB dependencies
cd ../backend
npm install
```

### Step 2: Deploy to Android Device

#### Option A: Local Network Deployment
1. Start the server on your computer:
   ```bash
   cd backend
   npm start
   ```

2. Find your computer's IP address:
   - Windows: `ipconfig`
   - Linux/Mac: `ifconfig`

3. On your Android device:
   - Open Chrome browser
   - Navigate to `http://YOUR_IP_ADDRESS:3001`
   - Tap menu (3 dots) → "Add to Home screen"
   - The app will now work like a native app

#### Option B: Using ngrok (Internet Accessible)
1. Install ngrok: https://ngrok.com/
2. Start your server: `npm start`
3. In another terminal: `ngrok http 3001`
4. Use the provided ngrok URL on your Android device

### Step 3: Offline Usage
- The PWA will cache essential files for offline use
- Database is stored locally as JSON files
- Works without internet connection once installed

## Method 2: Termux Deployment (Advanced)

### Run directly on Android device using Termux:

1. Install Termux from F-Droid or Google Play
2. Setup Node.js in Termux:
   ```bash
   pkg update
   pkg install nodejs git
   ```

3. Clone and setup the project:
   ```bash
   git clone [your-repo-url] lifelogger
   cd lifelogger
   npm install
   ```

4. Start the application:
   ```bash
   cd backend
   npm start
   ```

5. Access via `http://localhost:3001` in your Android browser

## Method 3: APK Build (Most Native-like)

### Using Capacitor to create an APK:

1. Install Capacitor:
   ```bash
   cd ui
   npm install @capacitor/core @capacitor/cli @capacitor/android
   npx cap init
   ```

2. Build and add Android platform:
   ```bash
   npm run build
   npx cap add android
   npx cap copy
   ```

3. Open in Android Studio and build APK

## Database Migration

If you have existing MySQL data:

```bash
cd backend
# Ensure MySQL is running and accessible
node migrate.js
```

This will transfer all your existing data to the LowDB JSON format.

## Configuration Files

### Environment Variables (.env)
```
PORT=3001
NODE_ENV=production
```

### PWA Features Included
- Offline functionality
- Add to home screen
- Responsive design
- App-like experience
- Background sync (when online)

## Security Considerations

1. **Local Network**: Only accessible on your network
2. **HTTPS**: Use ngrok or proper SSL for production
3. **Data Backup**: Regular JSON file backups recommended
4. **Network Security**: Consider VPN for remote access

## Troubleshooting

### Common Issues:
1. **Port conflicts**: Change PORT in .env file
2. **Network access**: Check firewall settings
3. **Cache issues**: Clear browser cache and reinstall PWA
4. **Performance**: LowDB is fast for < 100k records

### Performance Tips:
- Regular data cleanup/archival
- Use pagination for large datasets
- Enable compression for network requests

## Backup and Restore

### Backup:
```bash
# Copy the database file
cp backend/data/keyvaluestore.json backup_$(date +%Y%m%d).json
```

### Restore:
```bash
# Replace the database file
cp backup_20241103.json backend/data/keyvaluestore.json
```

## Updates and Maintenance

1. **Code Updates**: Pull latest code and restart server
2. **Data Migration**: Use the import/export endpoints
3. **PWA Updates**: Users will get prompted to update automatically

This setup gives you a fully functional mobile life logging app that works offline and stores data locally on your device!