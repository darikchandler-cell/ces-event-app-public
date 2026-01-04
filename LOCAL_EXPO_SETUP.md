# ✅ Local Expo Experience Setup

## Current Configuration

### ✅ Environment Variables
- **`mobile/.env`**: `EXPO_PUBLIC_API_URL=http://localhost:3000/api`
- **Status**: Configured for local development

### ✅ Config Logic
- **`mobile/constants/config.ts`**: Automatically handles localhost for:
  - iOS Simulator: Uses `localhost`
  - Android Emulator: Uses `10.0.2.2` (auto-converted)
  - Web: Uses `localhost`
  - Physical Device: Would need your computer's IP

### ✅ Debug Logging
- Console shows: `[Config] Using API URL: http://localhost:3000/api`
- You can verify which URL is being used

## To Access Local Experience on Expo

### 1. Start Local API Server
```bash
cd api
vercel dev --listen 3000
```

### 2. Start Expo
```bash
cd mobile
npx expo start --clear
```

### 3. Connect to Expo
- **iOS Simulator**: Press `i`
- **Android Emulator**: Press `a`
- **Web**: Press `w`
- **Physical Device**: Scan QR code with Expo Go

### 4. Verify Local Connection
Check console logs for:
```
[Config] Using API URL: http://localhost:3000/api
[API] getEvents response: 163 events, total: 163
```

## What You'll Get

✅ **Same Data**: All 163 events from local database  
✅ **Same Features**: All functionality works locally  
✅ **Fast Development**: No network latency  
✅ **Easy Debugging**: Can see all API calls in console  

## Troubleshooting

### If App Uses Production API Instead

1. **Check `.env` file**:
   ```bash
   cat mobile/.env | grep API_URL
   ```
   Should show: `EXPO_PUBLIC_API_URL=http://localhost:3000/api`

2. **Restart Expo with cleared cache**:
   ```bash
   cd mobile
   npx expo start --clear
   ```

3. **Check console logs**:
   - Look for `[Config] Using API URL:`
   - Should show `http://localhost:3000/api` (or `10.0.2.2` for Android)

### If Local API Not Responding

1. **Start API server**:
   ```bash
   cd api
   vercel dev --listen 3000
   ```

2. **Verify it's running**:
   ```bash
   curl http://localhost:3000/api/calendar/sync -X GET -H "x-vercel-cron: 1"
   ```

3. **Check port**:
   ```bash
   lsof -i :3000
   ```

## Summary

✅ **Local API**: Configured and ready  
✅ **Expo Config**: Auto-handles localhost  
✅ **Environment**: Set for local development  
✅ **Experience**: Same as production, but local  

**You can now access the same experience locally on Expo!**


