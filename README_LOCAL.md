# 🚀 Local Development - Ready to Run!

## ✅ Status: All Systems Ready

The app is fully configured and tested for local development. All checks pass!

## Quick Start

### Option 1: Automated (Recommended)
```bash
./start-local.sh
```

This will:
- Start API server on port 3000 (background)
- Start mobile app with Expo
- Show logs in `logs/api.log`
- Clean up on exit (Ctrl+C)

### Option 2: Manual Start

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

Then:
- Press `i` for iOS simulator
- Press `a` for Android emulator  
- Scan QR code with Expo Go app

## Verification

Before starting, verify everything is set up:
```bash
./scripts/verify-local-setup.sh
```

Or run the complete test suite:
```bash
./scripts/test-local-complete.sh
```

## API Endpoints

Once the API is running, all endpoints are available at `http://localhost:3000/api/*`:

### Authentication
- `POST /api/auth/verify-code` - Verify access code
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/verify` - Verify JWT token
- `POST /api/auth/refresh` - Refresh token

### Calendar
- `GET /api/calendar/events` - Get events
- `POST /api/calendar/sync` - Sync calendar
- `GET /api/calendar/stats` - Get statistics

### Routes
- `POST /api/routes/optimize` - Optimize route
- `GET /api/routes/list` - List saved routes
- `POST /api/routes/save` - Save route
- `GET /api/routes/nearby` - Find nearby events

### Other
- `GET /api/version` - Get version info
- `POST /api/report-error` - Report errors

## Testing the API

```bash
# Test version endpoint
curl http://localhost:3000/api/version

# Test auth endpoint
curl http://localhost:3000/api/auth/verify-code \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"code":"CES2025"}'
```

Expected response: `{"valid":true}`

## Environment Variables

### API (`api/.env.local`)
- `NEON_DATABASE_URL` - Database connection
- `JWT_SECRET` - JWT signing secret
- `JWT_REFRESH_SECRET` - Refresh token secret
- `GOOGLE_MAPS_API_KEY` - Maps API key
- `GOOGLE_PLACES_API_KEY` - Places API key
- `GOOGLE_CALENDAR_SERVICE_ACCOUNT` - Service account JSON
- `GOOGLE_CALENDAR_ID` - Calendar ID

### Mobile (`mobile/.env`)
- `EXPO_PUBLIC_API_URL` - API endpoint (http://localhost:3000/api)
- `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` - Maps API key
- `EXPO_PUBLIC_GOOGLE_PLACES_API_KEY` - Places API key
- `EXPO_PUBLIC_GOOGLE_ANALYTICS_ID` - Analytics ID (optional)

## Important Notes

1. ✅ **Always run `vercel dev` from project root** - not from `api/` directory
2. ✅ API functions are automatically detected from `api/` directory
3. ✅ Test files are excluded from TypeScript compilation
4. ✅ Build uses `--skipLibCheck` to avoid test-related errors

## Troubleshooting

### Port 3000 Already in Use
```bash
lsof -ti:3000 | xargs kill -9
```

### API Not Starting
- Check logs: `tail -f logs/api.log`
- Verify environment: `./scripts/verify-local-setup.sh`
- Ensure you're running from project root

### Mobile App Not Connecting
- Verify `mobile/.env` has correct API URL
- For physical devices, use your computer's IP address
- Ensure API server is running first

### TypeScript Errors
- API: `cd api && npm run type-check`
- Mobile: `cd mobile && npm run type-check`
- Errors in test files are non-blocking (excluded from build)

## Scripts Available

- `./scripts/verify-local-setup.sh` - Verify setup
- `./scripts/test-local-complete.sh` - Complete test suite
- `./scripts/start-api-local.sh` - Start API only
- `./start-local.sh` - Start both API and mobile

## Next Steps

1. ✅ Setup verified
2. ✅ API tested and working
3. ✅ Mobile app configured
4. 🚀 **Ready to develop!**

Start coding and both servers will hot-reload automatically!

