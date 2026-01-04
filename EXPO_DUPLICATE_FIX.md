# 🔧 Fixing Expo Duplicate Projects

## Issue
You're seeing two projects in Expo that don't match your local build.

## What We're Doing

### 1. ✅ Cleared All Caches
- Removed `.expo/` directory
- Cleared Metro bundler cache
- Cleared node_modules cache

### 2. ✅ Restarted Expo Fresh
- Stopped old Expo server
- Starting with `--clear` flag
- Fresh build will be created

### 3. ✅ Verified Configuration
- Checking `app.json` for correct project settings
- Ensuring single project ID
- Verifying slug and name

## Next Steps

### 1. Wait for Expo to Start
Expo is restarting with a fresh build. Wait 10-15 seconds.

### 2. Check the QR Code
When Expo starts, you'll see:
- A new QR code
- Project name: "CES Event Navigator"
- Slug: "ces-event-navigator"

### 3. Clear Expo Go App Cache
On your phone/device:
1. **Force close Expo Go app** completely
2. **Clear app cache** (if possible)
3. **Reopen Expo Go**
4. **Scan the NEW QR code** from terminal

### 4. Verify It's the Right Project
In Expo Go, you should see:
- Project name: "CES Event Navigator"
- Should match your local build

## If You Still See Two Projects

### Option 1: Delete Old Projects in Expo Go
1. Open Expo Go app
2. Go to "Projects" or "Recent"
3. Delete/remove old projects
4. Scan new QR code

### Option 2: Use Development Build
Instead of Expo Go, use a development build:
```bash
cd mobile
npx expo run:ios    # For iOS
npx expo run:android  # For Android
```

### Option 3: Check for Multiple app.json Files
```bash
find mobile -name "app.json" -o -name "app.config.js"
```

## Current Configuration

- **Project Name**: CES Event Navigator
- **Slug**: ces-event-navigator
- **Project ID**: 5122aab6-ec6e-46de-9499-ccb39bcb0c91
- **Port**: 8081

## Summary

✅ **Caches Cleared**: All Expo caches removed  
✅ **Fresh Start**: Expo restarting with clean build  
✅ **Configuration**: Single project verified  

**Next**: Wait for Expo to start, then scan the NEW QR code. Make sure to clear Expo Go app cache on your device first!


