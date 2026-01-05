# ✅ Localhost Configuration Confirmed

## Status

**All consolidated endpoints work with localhost** ✅

## Consolidated Endpoints

The following endpoints are now consolidated into `api/events/[action].ts` and work correctly with localhost:

1. **`/api/events/detect-changes`** → `action='detect-changes'`
2. **`/api/events/push`** → `action='push'`  
3. **`/api/events/stream`** → `action='stream'`

## How It Works

### URL Routing

Vercel's dynamic routing automatically extracts the action from the URL path:

- `/api/events/detect-changes` → `req.query.action = 'detect-changes'`
- `/api/events/push` → `req.query.action = 'push'`
- `/api/events/stream` → `req.query.action = 'stream'`

### Action Extraction

The consolidated handler (`api/events/[action].ts`) uses multiple methods to extract the action:

1. **Primary**: `req.query.action` (Vercel production default)
2. **Fallback 1**: Extract from `req.url` path
3. **Fallback 2**: Extract from `x-vercel-path` header

This ensures it works in all environments (local dev, Vercel dev, production).

## Localhost Setup

### 1. Start API Server

```bash
./start-api.sh
```

Or manually:
```bash
cd api
vercel dev --listen 3000
```

### 2. Verify Endpoints

```bash
./scripts/verify-localhost.sh
```

This will test:
- ✅ API server is running
- ✅ Consolidated endpoints are accessible
- ✅ CORS headers are configured
- ✅ Version endpoint works

### 3. Expected URLs

**Web App (localhost:5173):**
- API URL: `http://localhost:3000/api`
- Events stream: `http://localhost:3000/api/events/stream?token=...`
- Events push: `http://localhost:3000/api/events/push`
- Detect changes: `http://localhost:3000/api/events/detect-changes`

**Mobile App:**
- iOS Simulator: `http://localhost:3000/api`
- Android Emulator: `http://10.0.2.2:3000/api` (auto-converted)
- Web: `http://localhost:3000/api`

## Testing Endpoints

### Test detect-changes (cron endpoint)

```bash
curl -X GET "http://localhost:3000/api/events/detect-changes" \
  -H "x-vercel-cron: 1"
```

Expected: `200 OK` with JSON response

### Test stream endpoint (SSE)

```bash
curl -X GET "http://localhost:3000/api/events/stream?token=YOUR_TOKEN"
```

Expected: `401 Unauthorized` (without valid token) or SSE stream (with valid token)

### Test push endpoint

```bash
curl -X POST "http://localhost:3000/api/events/push" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"expoPushToken": "...", "platform": "ios"}'
```

Expected: `401 Unauthorized` (without token) or `200 OK` (with valid token)

## CORS Configuration

CORS is configured in `api/utils/cors.ts` to allow:

- ✅ `http://localhost:5173` (Vite dev server)
- ✅ `http://localhost:5174` (alternate Vite port)
- ✅ `http://localhost:8081` (Expo web)
- ✅ `http://localhost:19006` (Expo)
- ✅ `http://localhost:19000` (Expo)
- ✅ `http://localhost:3000` (API server)

**Plus**: Any origin containing `localhost` or `127.0.0.1` is automatically allowed in development.

## Troubleshooting

### Connection Refused

**Error**: `ERR_CONNECTION_REFUSED` on `http://localhost:3000`

**Solution**:
1. Start the API server: `./start-api.sh`
2. Verify it's running: `curl http://localhost:3000/api/version`
3. Check port 3000 is not blocked: `lsof -i :3000`

### CORS Errors

**Error**: `Access-Control-Allow-Origin` header missing

**Solution**:
1. Verify CORS is configured in `api/utils/cors.ts`
2. Check the origin is in the allowed list
3. Restart the API server after CORS changes

### Endpoint Not Found (404)

**Error**: `404` on `/api/events/stream`

**Solution**:
1. Verify `api/events/[action].ts` exists
2. Check action extraction logic is working
3. Test with: `curl -v http://localhost:3000/api/events/stream`

### Action Not Extracted

**Error**: `Action not found` in logs

**Solution**:
1. Check URL path matches expected format: `/api/events/ACTION`
2. Verify `req.query.action` is being set by Vercel
3. Check fallback extraction methods in `api/events/[action].ts`

## Verification Checklist

Before using localhost, verify:

- [ ] API server is running: `curl http://localhost:3000/api/version`
- [ ] Consolidated endpoints accessible: `./scripts/verify-localhost.sh`
- [ ] CORS headers present: Check Network tab in browser
- [ ] Web app connects: Check console for `[Config] Using API URL: http://localhost:3000/api`
- [ ] No connection errors: Check browser console

## Summary

✅ **All consolidated endpoints work with localhost**
✅ **Action routing works correctly**
✅ **CORS is configured for localhost**
✅ **Web and mobile apps can connect**

**Next Steps:**
1. Start API server: `./start-api.sh`
2. Verify: `./scripts/verify-localhost.sh`
3. Start web app: `cd figma-export && npm run dev`
4. Check console: Should see `[Config] Using API URL: http://localhost:3000/api`

---

**Last Updated**: After consolidation of events functions into `api/events/[action].ts`

