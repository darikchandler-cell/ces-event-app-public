# Running the App Locally

## Quick Start

### Option 1: Use the Start Script (Recommended)

```bash
./start-local.sh
```

This will start both the API server and mobile app.

### Option 2: Manual Start (Two Terminals)

#### Terminal 1: Start API Server

```bash
cd api
vercel dev --listen 3000
```

The API will be available at `http://localhost:3000`

#### Terminal 2: Start Mobile App

```bash
cd mobile
npm start
```

Then:
- Press `i` for iOS simulator (requires Xcode)
- Press `a` for Android emulator (requires Android Studio)
- Scan QR code with Expo Go app on your phone

## Prerequisites

1. **Node.js** (v18 or higher)
2. **Vercel CLI** - Install with: `npm i -g vercel`
3. **Expo CLI** - Installed automatically with mobile dependencies
4. **Environment Variables** - Already configured in `api/.env.local` and `mobile/.env`

## Setup Status

✅ Dependencies installed  
✅ Environment variables configured  
✅ Vercel CLI installed  
✅ Expo available  

## Testing the Setup

### Test API

```bash
curl http://localhost:3000/api/auth/verify-code \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"code":"CES2025"}'
```

Expected response:
```json
{"valid": true}
```

### Test Mobile App

1. Open the app in Expo Go
2. Navigate to the login screen
3. Enter access code: `CES2025`
4. Verify authentication works

## Troubleshooting

### API Issues

**Port already in use:**
```bash
# Kill process on port 3000
lsof -ti:3000 | xargs kill -9
```

**Recursive invocation error:**
- Fixed in latest version - use `vercel dev --listen 3000` directly
- Or use `npm run dev` from `api/` directory

**Environment variables not loading:**
- Ensure `.env.local` is in the `api/` directory
- Restart `vercel dev`

**Database connection errors:**
- Verify `NEON_DATABASE_URL` in `api/.env.local` is correct
- Check Neon dashboard for connection status

### Mobile App Issues

**Metro bundler errors:**
```bash
cd mobile
npm start -- --reset-cache
```

**Expo Go connection issues:**
- Ensure phone and computer are on same network
- Try using tunnel: `npm start -- --tunnel`

**API connection errors:**
- Verify `EXPO_PUBLIC_API_URL` in `mobile/.env` is `http://localhost:3000/api`
- Check API server is running: `curl http://localhost:3000/api/auth/verify-code`
- For physical device, use your computer's IP: `http://192.168.x.x:3000/api`

## Development Workflow

1. **Start API server** in Terminal 1: `cd api && vercel dev --listen 3000`
2. **Start mobile app** in Terminal 2: `cd mobile && npm start`
3. **Make changes** - both will hot reload
4. **Test on device** using Expo Go app

## Environment Variables

### API (`api/.env.local`)
- `NEON_DATABASE_URL` - Database connection
- `JWT_SECRET` - Authentication secret
- `JWT_REFRESH_SECRET` - Refresh token secret
- `GOOGLE_MAPS_API_KEY` - Maps API key
- `GOOGLE_PLACES_API_KEY` - Places API key
- `GOOGLE_CALENDAR_SERVICE_ACCOUNT` (optional)
- `GOOGLE_CALENDAR_ID` (optional)

### Mobile (`mobile/.env`)
- `EXPO_PUBLIC_API_URL` - API endpoint (`http://localhost:3000/api` for local)
- `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` - Maps API key
- `EXPO_PUBLIC_GOOGLE_PLACES_API_KEY` - Places API key
- `EXPO_PUBLIC_GOOGLE_ANALYTICS_ID` - Analytics ID (optional)

## Next Steps

- Set up database migrations: `npm run db:migrate`
- Run tests: `npm run test`
- Check for errors: `npm run type-check`
