# 🚀 Quick Restart Instructions

## ✅ Cache Cleared & Servers Restarted

### Current Status
- ✅ **Expo**: Running on port 8081 (with cleared cache)
- ⏳ **API**: Starting on port 3000

## To Complete the Restart

### Option 1: Use the Start Script (Easiest)

```bash
cd /Users/workstationa/Library/CloudStorage/OneDrive-Personal/Cursor/ces-event-app
./start-local.sh
```

### Option 2: Manual Start (Two Terminals)

#### Terminal 1 - API Server:
```bash
cd api
vercel dev --listen 3000
```

#### Terminal 2 - Mobile App:
```bash
cd mobile
npx expo start --clear --port 8081
```

## What Was Cleared

✅ Expo cache (`.expo`, `node_modules/.cache`)  
✅ Metro bundler cache  
✅ API cache (`.vercel/cache`)  
✅ All running processes stopped and restarted  

## After Servers Start

1. **Connect to Expo** (scan QR code or press `i`/`a`)
2. **Pull down to refresh** the events list
3. **You should see "163 events"** instead of "12 events"

## Verify API is Working

```bash
# Check if API is running
curl http://localhost:3000/api/calendar/sync -X GET -H "x-vercel-cron: 1"
```

Should return: `{"success":true,"total":163,...}`

## Summary

All caches have been cleared. Restart the API server manually if needed, then refresh your app to see all 163 events!

