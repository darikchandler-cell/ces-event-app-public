# 🚀 Quick Run Guide

## Running the Application

### Option 1: Run API Locally (Recommended for Testing)

```bash
# Start the API server
cd api
vercel dev --listen 3000
```

**API will be available at**: `http://localhost:3000/api`

**Test endpoints**:
```bash
# Test routes list
curl http://localhost:3000/api/routes/list

# Test authentication
curl -X POST http://localhost:3000/api/auth/verify-code \
  -H "Content-Type: application/json" \
  -d '{"code":"CES2025A"}'
```

### Option 2: Run Mobile App

```bash
# Start the mobile app (Expo)
cd mobile
npm start
```

Then:
- Press `i` for iOS simulator
- Press `a` for Android emulator
- Press `w` for web browser
- Scan QR code with Expo Go app on your phone

### Option 3: Run Both (API + Mobile)

```bash
# From project root
npm start
```

This will:
1. Start API server in background (logs: `logs/api.log`)
2. Start mobile app with Expo

### Option 4: Use Production API (Already Deployed!)

**Production API URL**: `https://ces-event-app-makersdarik.vercel.app/api`

No need to run locally - it's already live! Just update your mobile app to use the production URL:

```bash
# Edit mobile/.env
EXPO_PUBLIC_API_URL=https://ces-event-app-makersdarik.vercel.app/api
```

## Available Endpoints

### Authentication
- `POST /api/auth/verify-code` - Verify access code
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/verify` - Verify JWT token

### Calendar
- `GET /api/calendar/events` - Get calendar events
- `POST /api/calendar/sync` - Sync with Google Calendar

### Routes
- `POST /api/routes/optimize` - Optimize route
- `GET /api/routes/list` - List saved routes
- `POST /api/routes/save` - Save a route
- `DELETE /api/routes/delete` - Delete a route
- `GET /api/routes/nearby` - Get nearby routes

### Parking
- `GET /api/parking/nearby` - Find nearby parking

### User Actions
- `POST /api/user/skip-event` - Skip an event
- `POST /api/user/restore-event` - Restore skipped event

## Environment Variables

### API (.env.local in api/ directory)
- `NEON_DATABASE_URL` - Database connection string
- `JWT_SECRET` - JWT signing secret
- `JWT_REFRESH_SECRET` - JWT refresh secret
- `GOOGLE_CALENDAR_SERVICE_ACCOUNT` - Google service account JSON
- `GOOGLE_CALENDAR_ID` - Google Calendar ID
- `GOOGLE_MAPS_API_KEY` - Google Maps API key
- `GOOGLE_PLACES_API_KEY` - Google Places API key

### Mobile (.env in mobile/ directory)
- `EXPO_PUBLIC_API_URL` - API base URL
- `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` - Google Maps API key
- `EXPO_PUBLIC_GOOGLE_PLACES_API_KEY` - Google Places API key

## Quick Test Commands

```bash
# Test API is running
curl http://localhost:3000/api/routes/list

# Test authentication
curl -X POST http://localhost:3000/api/auth/verify-code \
  -H "Content-Type: application/json" \
  -d '{"code":"CES2025A"}'

# Test production API
curl https://ces-event-app-makersdarik.vercel.app/api/routes/list
```

## Troubleshooting

### API not starting?
```bash
# Check if port 3000 is in use
lsof -ti:3000

# Kill process on port 3000
kill -9 $(lsof -ti:3000)

# Try again
cd api && vercel dev --listen 3000
```

### Missing environment variables?
```bash
# Pull from Vercel
cd api
vercel env pull .env.local
```

### Mobile app not connecting?
- Check `mobile/.env` has correct `EXPO_PUBLIC_API_URL`
- Make sure API is running or use production URL
- Check network connectivity





