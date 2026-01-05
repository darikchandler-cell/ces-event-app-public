# Quick Start: Localhost API

## Start Local API Server

```bash
./start-api.sh
```

This will:
- ✅ Kill any process on port 3000
- ✅ Check for required environment files
- ✅ Start Vercel dev server on `http://localhost:3000`
- ✅ Configure CORS for localhost origins

## Verify It's Working

```bash
./scripts/verify-localhost.sh
```

Expected output:
```
✅ API server is running
✅ Consolidated endpoints are accessible
✅ CORS headers present
```

## Test Endpoints

### Version (no auth required)
```bash
curl http://localhost:3000/api/version
```

### Events Stream (requires auth token)
```bash
curl "http://localhost:3000/api/events/stream?token=YOUR_TOKEN"
```

### Detect Changes (cron endpoint)
```bash
curl -X GET "http://localhost:3000/api/events/detect-changes" \
  -H "x-vercel-cron: 1"
```

## Web App Connection

Once API is running:
1. Start web app: `cd figma-export && npm run dev`
2. Check browser console: Should see `[Config] Using API URL: http://localhost:3000/api`
3. No more `ERR_CONNECTION_REFUSED` errors

## Troubleshooting

### Port 3000 Already in Use
```bash
# Kill process on port 3000
lsof -ti:3000 | xargs kill -9
```

### Missing Environment Variables
```bash
cd api
vercel env pull .env.local
```

### CORS Errors
- Verify API server is running
- Check `api/utils/cors.ts` includes your origin
- Restart API server after CORS changes

## Consolidated Endpoints

All these work with localhost:
- ✅ `/api/events/detect-changes` → `api/events/[action].ts`
- ✅ `/api/events/push` → `api/events/[action].ts`
- ✅ `/api/events/stream` → `api/events/[action].ts`

See [LOCALHOST_CONFIRMED.md](./LOCALHOST_CONFIRMED.md) for full details.

