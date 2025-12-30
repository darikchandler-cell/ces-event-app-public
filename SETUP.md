# CES Event Navigator - Setup Guide

Complete setup guide for the CES Event Navigator app using Neon CLI and Vercel CLI.

## Prerequisites

- Node.js 18+
- Neon CLI (already installed: `neon --version`)
- Vercel CLI (already installed: `vercel --version`)
- Expo CLI (for mobile app)
- Google Cloud account (for Calendar and Maps APIs)

## Step 1: Database Setup (Neon)

### 1.1 Create Neon Project

```bash
# Login to Neon
neon auth

# Create new project
neon projects create ces-event-navigator

# Get connection string (save this!)
neon connection-string
```

### 1.2 Run Migrations

```bash
# From project root
cd database

# Apply initial schema
neon migrations apply migrations/001_initial_schema.sql

# Seed access codes (optional)
neon migrations apply migrations/002_seed_access_codes.sql
```

### 1.3 Verify Setup

```bash
# Test connection
neon query "SELECT COUNT(*) FROM access_codes"

# View tables
neon query "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'"
```

## Step 2: Backend API Setup (Vercel)

### 2.1 Install API Dependencies

```bash
cd api
npm install
```

### 2.2 Initialize Vercel Project

```bash
# Login to Vercel
vercel login

# Link project (from project root)
vercel link

# Or create new project
vercel
```

### 2.3 Set Environment Variables

```bash
# Set all required variables
vercel env add NEON_DATABASE_URL production
# Paste your Neon connection string when prompted

vercel env add JWT_SECRET production
# Generate a secure random string (e.g., openssl rand -base64 32)

vercel env add JWT_REFRESH_SECRET production
# Generate another secure random string

# Google Calendar (you'll add these after setting up Google Cloud)
vercel env add GOOGLE_CALENDAR_SERVICE_ACCOUNT production
vercel env add GOOGLE_CALENDAR_ID production

# Google Maps (you'll add these after getting API keys)
vercel env add GOOGLE_MAPS_API_KEY production
vercel env add GOOGLE_PLACES_API_KEY production
```

### 2.4 Local Development

```bash
# Create .env file in api/ directory
cd api
cat > .env << EOF
NEON_DATABASE_URL=your_neon_connection_string
JWT_SECRET=your_jwt_secret
JWT_REFRESH_SECRET=your_refresh_secret
GOOGLE_CALENDAR_SERVICE_ACCOUNT=your_service_account_json
GOOGLE_CALENDAR_ID=your_calendar_id
GOOGLE_MAPS_API_KEY=your_maps_key
GOOGLE_PLACES_API_KEY=your_places_key
EOF

# Run local dev server
vercel dev
```

### 2.5 Deploy

```bash
# Deploy to preview
vercel deploy

# Deploy to production
vercel deploy --prod
```

## Step 3: Google Cloud Setup

### 3.1 Create Google Cloud Project

1. Go to https://console.cloud.google.com
2. Create new project: "CES Event Navigator"
3. Enable APIs:
   - Google Calendar API
   - Google Maps JavaScript API
   - Google Places API
   - Geocoding API

### 3.2 Create Service Account (for Calendar)

1. Go to IAM & Admin > Service Accounts
2. Create service account: "ces-calendar-sync"
3. Grant role: "Calendar API > Calendar Reader"
4. Create JSON key and download
5. Share your private calendar with the service account email

### 3.3 Create API Keys (for Maps)

1. Go to APIs & Services > Credentials
2. Create API Key for Maps
3. Restrict to:
   - Google Maps JavaScript API
   - Google Places API
   - Geocoding API
4. Add to Vercel environment variables

## Step 4: Mobile App Setup

### 4.1 Install Dependencies

```bash
cd mobile
npm install
```

### 4.2 Configure Environment

```bash
# Create .env file
cat > .env << EOF
EXPO_PUBLIC_API_URL=https://your-vercel-app.vercel.app/api
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_maps_key
EXPO_PUBLIC_GOOGLE_PLACES_API_KEY=your_places_key
EXPO_PUBLIC_GOOGLE_ANALYTICS_ID=your_analytics_id
EOF
```

### 4.3 Run App

```bash
# Start Expo
npm start

# Run on iOS
npm run ios

# Run on Android
npm run android
```

## Step 5: Access Codes Management

### Option 1: Config File (Recommended for MVP)

Edit `config/access-codes.json`:

```json
{
  "activeCodes": ["CES2025", "YOURCODE"],
  "revokedCodes": []
}
```

### Option 2: Database

```bash
# Add via Neon CLI
neon query "INSERT INTO access_codes (code) VALUES ('YOURCODE')"

# Revoke code
neon query "UPDATE access_codes SET revoked_at = NOW() WHERE code = 'YOURCODE'"
```

## Step 6: Testing

### Test Database

```bash
# Check access codes
neon query "SELECT * FROM access_codes"

# Check users
neon query "SELECT email, created_at FROM users"
```

### Test API

```bash
# Test verify code endpoint
curl -X POST https://your-app.vercel.app/api/auth/verify-code \
  -H "Content-Type: application/json" \
  -d '{"code": "CES2025"}'

# Test registration
curl -X POST https://your-app.vercel.app/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "accessCode": "CES2025"}'
```

### Test Mobile App

1. Launch app
2. Enter access code: `CES2025`
3. Register with email
4. Verify authentication works

## Troubleshooting

### Database Connection Issues

```bash
# Verify connection string
neon connection-string

# Test connection
neon query "SELECT 1"
```

### API Issues

```bash
# Check Vercel logs
vercel logs

# Test locally
vercel dev
```

### Mobile App Issues

```bash
# Clear cache
expo start -c

# Reset Metro bundler
rm -rf node_modules && npm install
```

## Next Steps

1. ✅ Database setup complete
2. ✅ API structure created
3. 🚧 Implement calendar sync endpoint
4. 🚧 Implement route optimization
5. 🚧 Build mobile app screens
6. 🚧 Add offline support
7. 🚧 Implement notifications

## Useful Commands

```bash
# Neon
neon projects list
neon connection-string
neon query "SELECT * FROM users"
neon dashboard

# Vercel
vercel env ls
vercel logs
vercel deploy --prod
vercel dev

# Mobile
cd mobile && npm start
cd mobile && npm run ios
cd mobile && npm run android
```


