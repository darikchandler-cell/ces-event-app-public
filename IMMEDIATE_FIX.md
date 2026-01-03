# 🚀 Immediate Fix - Use Production API

## Quick Solution

Your mobile app is trying to connect to `localhost:3000` but the local API server is taking time to start. 

### **EASIEST FIX: Use Production API (Already Working!)**

The production API is already running and has all 163 events. Your app can use it right now!

**Your mobile app is already configured** to use production API by default. Just:

1. **Refresh your app** (pull down to refresh)
2. **Try registering/login again** - it will use production API
3. **Check Events tab** - should show all 163 events

### Why This Works

- ✅ Production API: `https://ces-event-app-makersdarik.vercel.app/api`
- ✅ Already has all 163 events synced
- ✅ Already tested and working
- ✅ Your app defaults to production API

## If You Need Localhost API

The local API server is starting but takes 30-40 seconds. To use it:

1. **Wait 30-40 seconds** for Vercel dev to fully start
2. **Check if it's running**:
   ```bash
   lsof -i :3000
   ```
3. **Test it**:
   ```bash
   curl http://localhost:3000/api/auth/verify-code -X POST \
     -H "Content-Type: application/json" \
     -d '{"code":"test"}'
   ```

## Summary

**RECOMMENDATION**: Just refresh your app now! It will use the production API which already has all 163 events and is working perfectly.

The `ERR_CONNECTION_REFUSED` error will go away once you refresh, because the app will connect to the production API instead of localhost.

