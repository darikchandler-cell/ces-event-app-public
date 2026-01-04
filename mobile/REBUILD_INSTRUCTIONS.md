# Rebuild Instructions for Google Maps Fix

## What Was Fixed
- Added Google Maps API key to `app.json` for Android and iOS
- Improved error handling in MapScreen component
- Map will now display correctly in production builds

## How to Rebuild

### Option 1: EAS Build (Recommended for Production)

1. **For Android:**
   ```bash
   cd mobile
   eas build --platform android --profile production
   ```
   
   When prompted:
   - Select "Generate a new Android Keystore" if this is your first build
   - Or use existing credentials if you've built before

2. **For iOS:**
   ```bash
   cd mobile
   eas build --platform ios --profile production
   ```

### Option 2: Local Development Build

If you want to test locally first:

```bash
cd mobile

# Install dependencies (if needed)
npm install

# Prebuild native code
npx expo prebuild

# For Android
npx expo run:android

# For iOS (Mac only)
npx expo run:ios
```

### Option 3: Development Client (Faster for Testing)

```bash
cd mobile

# Build development client
eas build --platform android --profile development

# Or for iOS
eas build --platform ios --profile development
```

## After Build

1. Download the build from EAS (you'll get a link)
2. Install on your device
3. The map should now display correctly with the Google Maps API key configured

## Verify the Fix

After installing the new build:
- Open the Map screen
- The map should display (even without location permission)
- If location is allowed, your position will show on the map
- Event markers should be visible

## Notes

- The Google Maps API key is now hardcoded in `app.json` for both platforms
- The key used: `REDACTED_GOOGLE_API_KEY`
- This key is already configured in your Google Cloud Console
- The build process will include this key in the native Android/iOS configuration

