# Running the App Locally

## Prerequisites

1. **Node.js** (v18 or higher)
2. **Vercel CLI** - Install with: `npm i -g vercel`
3. **Expo CLI** - Installed automatically with mobile dependencies
4. **Environment Variables** - See setup steps below

## Quick Start

### Option 1: Use the Start Script

```bash
npm run start
```

This will start both the API server and mobile app.

### Option 2: Manual Start

#### Terminal 1: Start API Server

```bash
cd api
vercel dev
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

## Setup Steps

### 1. Install Dependencies

```bash
# Install API dependencies
cd api
npm install

# Install mobile dependencies
cd ../mobile
npm install
```

### 2. Configure Environment Variables

#### API Environment (api/.env.local)

Copy the example file and fill in your values:

```bash
cp api/.env.example api/.env.local
```

Required variables:
- `NEON_DATABASE_URL` - Your Neon PostgreSQL connection string
- `GOOGLE_MAPS_API_KEY` - Google Maps API key
- `GOOGLE_PLACES_API_KEY` - Google Places API key
- `JWT_SECRET` - Secret for JWT tokens (generate a random string)
- `JWT_REFRESH_SECRET` - Secret for refresh tokens (generate a random string)

Optional:
- `GOOGLE_CALENDAR_SERVICE_ACCOUNT` - Google service account JSON
- `GOOGLE_CALENDAR_ID` - Google Calendar ID

#### Mobile Environment (mobile/.env)

The file should contain:

```env
API_URL=http://localhost:3000
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
GOOGLE_ANALYTICS_ID=your_analytics_id_here
```

### 3. Link Vercel Project (First Time Only)

```bash
cd api
vercel link
```

Follow the prompts to link to your Vercel project or create a new one.

## Running the App

### API Server

```bash
cd api
vercel dev
```

The server will:
- Start on `http://localhost:3000`
- Hot reload on file changes
- Use environment variables from `.env.local`

### Mobile App

```bash
cd mobile
npm start
```

Options:
- **iOS Simulator**: Press `i` (requires Xcode)
- **Android Emulator**: Press `a` (requires Android Studio)
- **Physical Device**: Scan QR code with Expo Go app

## Testing the Setup

### Test API

```bash
# Health check
curl http://localhost:3000/api/auth/verify-code \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"code":"CES2025"}'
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

**Environment variables not loading:**
- Ensure `.env.local` is in the `api/` directory
- Restart `vercel dev`

**Database connection errors:**
- Verify `NEON_DATABASE_URL` is correct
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
- Verify `API_URL` in `mobile/.env` matches API server URL
- Check API server is running
- For physical device, use your computer's IP: `http://192.168.x.x:3000`

## Development Workflow

1. **Start API server** in one terminal
2. **Start mobile app** in another terminal
3. **Make changes** - both will hot reload
4. **Test on device** using Expo Go app

## Next Steps

- Set up database migrations: `npm run db:migrate`
- Run tests: `npm run test`
- Check for errors: `npm run type-check`

