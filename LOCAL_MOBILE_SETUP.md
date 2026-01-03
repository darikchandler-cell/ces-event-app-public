# Running Mobile App Locally - Quick Fix Guide

## Current Situation
- ✅ Mobile app code changes are committed
- ⚠️ Vercel deployments are failing (but one is working)
- ✅ Mobile app runs locally and connects to production API

## Why You're Still Seeing 12 Events

Since you're running the mobile app **locally**, the code changes I made need to be **reloaded** in your local app.

### The Fix

1. **Restart Expo Dev Server**:
   ```bash
   cd mobile
   # Stop the current server (Ctrl+C)
   npm start
   # Or: npx expo start --clear
   ```

2. **Reload the App**:
   - Press `r` in the Expo terminal to reload
   - Or shake device/simulator and tap "Reload"
   - Or close and reopen the app

3. **Clear Cache** (if still showing 12):
   - Pull down to refresh (this now clears cache)
   - Or: Shake device → "Clear cache and reload"

## API Configuration

Your mobile app is configured to use:
- **Production API**: `https://ces-event-app-makersdarik.vercel.app/api` (default)
- **Local API**: Set `EXPO_PUBLIC_API_URL=http://localhost:3000/api` in `mobile/.env` if you want to use local API

## What Changed in the Code

1. **`mobile/services/api.ts`**:
   - Now always requests `limit=500` to get all events

2. **`mobile/hooks/useEvents.ts`**:
   - Clears cache when you pull to refresh
   - Ensures fresh data on manual refresh

## Testing

After restarting:
1. Pull down to refresh the events list
2. Should see all 161 events (not just 12)
3. Check the event count at the top of the list

## Vercel Deployment Issues

The Vercel deployments are showing errors, but there's one working deployment:
- Working: `ces-event-1s6c02aao-makersdarik.vercel.app` (7 minutes ago)
- The production URL should still work

If you want to use a local API instead:
1. Start local API: `cd api && vercel dev`
2. Set env var: `EXPO_PUBLIC_API_URL=http://localhost:3000/api` in `mobile/.env`
3. Restart Expo


