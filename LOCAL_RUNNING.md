# ✅ Local Development - Now Working!

## Issues Fixed

1. **TypeScript Configuration**: Excluded test files from TypeScript compilation
2. **Build Command**: Added `--skipLibCheck` to prevent test file errors during build
3. **Vercel Dev**: Running from project root properly detects API functions

## How to Run

### Quick Start (Recommended)

```bash
./start-local.sh
```

This will:
1. Start API server on port 3000 in background
2. Start mobile app with Expo
3. Show logs in `logs/api.log`

### Manual Start

**Terminal 1 - API:**
```bash
# From project root
vercel dev --listen 3000
```

**Terminal 2 - Mobile:**
```bash
cd mobile
npm start
```

## Testing

Test the API:
```bash
curl http://localhost:3000/api/auth/verify-code \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"code":"CES2025"}'
```

Expected: `{"valid":true}`

## API Endpoints

All endpoints are available at `http://localhost:3000/api/*`:

- `POST /api/auth/verify-code` - Verify access code
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login user
- `GET /api/calendar/events` - Get events
- `POST /api/routes/optimize` - Optimize route
- And more...

## Important Notes

1. ✅ **Always run `vercel dev` from project root** - not from `api/` directory
2. ✅ API functions in `api/` are automatically detected
3. ✅ Test files are excluded from TypeScript compilation
4. ✅ Build uses `--skipLibCheck` to avoid test-related errors

## Verification

Before starting, verify setup:
```bash
./scripts/verify-local-setup.sh
```

All checks should pass! ✅

