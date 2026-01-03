# Local Development Guide

Complete guide for running the CES Event Navigator app locally.

## ✅ Prerequisites Check

Run the verification script to check your setup:

```bash
./scripts/verify-local-setup.sh
```

This will verify:
- ✅ Node.js (v18+) is installed
- ✅ Vercel CLI is installed
- ✅ Dependencies are installed
- ✅ Environment variables are configured
- ✅ Port 3000 is available

## 🚀 Quick Start

### Option 1: Automated Start (Recommended)

```bash
./start-local.sh
```

This script will:
1. Start the API server on port 3000 in the background
2. Start the mobile app with Expo
3. Show logs in `logs/api.log`
4. Clean up processes on exit (Ctrl+C)

### Option 2: Manual Start (Two Terminals)

#### Terminal 1: API Server

```bash
cd api
vercel dev --listen 3000
```

The API will be available at `http://localhost:3000/api`

#### Terminal 2: Mobile App

```bash
cd mobile
npm start
```

Then:
- Press `i` for iOS simulator (requires Xcode)
- Press `a` for Android emulator (requires Android Studio)
- Scan QR code with Expo Go app on your phone

## 📋 Setup Checklist

### 1. Install Prerequisites

```bash
# Check Node.js version (should be 18+)
node --version

# Install Vercel CLI globally (if not already installed)
npm i -g vercel

# Verify Vercel CLI
vercel --version
```

### 2. Install Dependencies

```bash
# Install API dependencies
cd api
npm install

# Install Mobile dependencies
cd ../mobile
npm install
```

### 3. Configure Environment Variables

#### API Environment (`api/.env.local`)

Pull from Vercel (recommended):
```bash
cd api
vercel env pull .env.local
```

Or create manually with these variables:
- `NEON_DATABASE_URL` - Database connection string
- `JWT_SECRET` - JWT signing secret
- `JWT_REFRESH_SECRET` - JWT refresh token secret
- `GOOGLE_MAPS_API_KEY` - Google Maps API key
- `GOOGLE_PLACES_API_KEY` - Google Places API key
- `GOOGLE_CALENDAR_SERVICE_ACCOUNT` - Service account JSON (optional)
- `GOOGLE_CALENDAR_ID` - Calendar ID (optional)

#### Mobile Environment (`mobile/.env`)

Create `mobile/.env` with:
```env
EXPO_PUBLIC_API_URL=http://localhost:3000/api
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_maps_key
EXPO_PUBLIC_GOOGLE_PLACES_API_KEY=your_places_key
EXPO_PUBLIC_GOOGLE_ANALYTICS_ID=your_analytics_id
```

**Note for Physical Devices:**
- iOS Simulator: `localhost` works
- Android Emulator: Use `10.0.2.2` instead of `localhost`
- Physical Device: Use your computer's IP address (e.g., `http://192.168.1.100:3000/api`)

### 4. Link Vercel Project (if not already linked)

```bash
cd api
vercel link
```

## 🧪 Testing the Setup

### Test API

```bash
# Test verify code endpoint
curl http://localhost:3000/api/auth/verify-code \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"code":"CES2025"}'

# Expected response: {"valid": true}
```

### Test Mobile App

1. Start the app using one of the methods above
2. Open Expo Go on your device/simulator
3. Navigate to the login screen
4. Enter access code: `CES2025`
5. Verify authentication works

## 🔧 Troubleshooting

### Port 3000 Already in Use

```bash
# Find and kill process on port 3000
lsof -ti:3000 | xargs kill -9

# Or use a different port
cd api
vercel dev --listen 3001
# Then update mobile/.env: EXPO_PUBLIC_API_URL=http://localhost:3001/api
```

### API Not Starting

**Check Vercel authentication:**
```bash
vercel whoami
```

**Check environment variables:**
```bash
cd api
cat .env.local | grep -v "SECRET" | grep -v "KEY"
```

**Check logs:**
```bash
tail -f logs/api.log
```

### Mobile App Not Connecting to API

**Check API URL:**
```bash
# Verify mobile/.env has correct URL
cat mobile/.env | grep EXPO_PUBLIC_API_URL
```

**For physical devices:**
1. Find your computer's IP: `ifconfig | grep "inet " | grep -v 127.0.0.1`
2. Update `mobile/.env`: `EXPO_PUBLIC_API_URL=http://YOUR_IP:3000/api`
3. Ensure phone and computer are on the same network

**Clear Metro cache:**
```bash
cd mobile
npm start -- --reset-cache
```

### Database Connection Errors

**Verify database URL:**
```bash
cd api
cat .env.local | grep NEON_DATABASE_URL
```

**Test connection:**
```bash
# If you have Neon CLI installed
neon query "SELECT 1"
```

### TypeScript Errors

The app can still run with TypeScript errors, but it's good to fix them:

```bash
# Check API types
cd api
npm run type-check

# Check Mobile types
cd ../mobile
npm run type-check
```

## 📱 Platform-Specific Notes

### iOS Simulator
- `localhost` works directly
- Requires Xcode installed
- Press `i` in Expo to launch

### Android Emulator
- Use `10.0.2.2` instead of `localhost` in `.env`
- Requires Android Studio installed
- Press `a` in Expo to launch

### Physical Device
- Use your computer's IP address
- Ensure device and computer are on same WiFi
- May need to allow firewall access on port 3000

## 🔄 Development Workflow

1. **Start API server** (Terminal 1):
   ```bash
   cd api
   vercel dev --listen 3000
   ```

2. **Start mobile app** (Terminal 2):
   ```bash
   cd mobile
   npm start
   ```

3. **Make changes** - Both will hot reload automatically

4. **Test on device** using Expo Go app

5. **Check logs**:
   - API logs: `tail -f logs/api.log`
   - Mobile logs: Check Expo terminal output

## 📝 Environment Variables Reference

### API (`api/.env.local`)

| Variable | Required | Description |
|----------|----------|-------------|
| `NEON_DATABASE_URL` | ✅ | PostgreSQL connection string |
| `JWT_SECRET` | ✅ | JWT signing secret |
| `JWT_REFRESH_SECRET` | ✅ | Refresh token secret |
| `GOOGLE_MAPS_API_KEY` | ✅ | Maps API key |
| `GOOGLE_PLACES_API_KEY` | ✅ | Places API key |
| `GOOGLE_CALENDAR_SERVICE_ACCOUNT` | ⚪ | Service account JSON |
| `GOOGLE_CALENDAR_ID` | ⚪ | Calendar ID |

### Mobile (`mobile/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `EXPO_PUBLIC_API_URL` | ✅ | API endpoint URL |
| `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` | ✅ | Maps API key |
| `EXPO_PUBLIC_GOOGLE_PLACES_API_KEY` | ✅ | Places API key |
| `EXPO_PUBLIC_GOOGLE_ANALYTICS_ID` | ⚪ | Analytics ID |

## 🎯 Next Steps

After verifying local setup works:

1. ✅ Run verification: `./scripts/verify-local-setup.sh`
2. ✅ Test API endpoints
3. ✅ Test mobile app authentication
4. ✅ Test event loading and display
5. ✅ Test route optimization
6. ✅ Test map functionality

## 📚 Additional Resources

- [API README](./api/README.md)
- [Mobile README](./mobile/README.md)
- [Database README](./database/README.md)
- [Setup Guide](./SETUP.md)

## ⚠️ Important Notes

- Environment files (`.env.local`, `.env`) are gitignored - never commit them
- For production, use Vercel environment variables
- Mobile app keys (`EXPO_PUBLIC_*`) are bundled into the app (they're public)
- Always verify setup with `./scripts/verify-local-setup.sh` before starting

