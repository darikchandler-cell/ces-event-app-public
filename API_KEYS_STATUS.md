# API Keys Status & Setup Guide

## Current Status: ⚠️ Keys Not Configured

### ✅ What's Ready
- ✅ Neon Database: Connected and configured
- ✅ Database connection string: Available
- ✅ Project structure: Complete
- ✅ Code ready: All API integrations coded

### ❌ What's Missing
All API keys need to be obtained and configured before the app can function.

---

## Required API Keys

### Backend API (Vercel) - Required

#### 1. Database
- ✅ **NEON_DATABASE_URL**: `postgresql://user:password@host/database?sslmode=requireser:password@host/database?sslmode=requires-east-1.aws.neon.tech/neondb?sslmode=require`
  - Status: ✅ **CONFIGURED**

#### 2. Authentication
- ❌ **JWT_SECRET**: Secret key for signing JWT tokens
  - Status: ❌ **NOT SET** (needs secure random string)
  - Generate: `openssl rand -base64 32`

- ❌ **JWT_REFRESH_SECRET**: Secret key for refresh tokens
  - Status: ❌ **NOT SET** (needs secure random string)
  - Generate: `openssl rand -base64 32`

#### 3. Google Calendar API
- ❌ **GOOGLE_CALENDAR_SERVICE_ACCOUNT**: JSON service account credentials
  - Status: ❌ **NOT SET** (needs Google Cloud setup)
  - Setup: See "Google Cloud Setup" below

- ❌ **GOOGLE_CALENDAR_ID**: Your private Google Calendar ID
  - Status: ❌ **NOT SET** (needs calendar ID)
  - Format: Usually an email address like `your-calendar@group.calendar.google.com`

#### 4. Google Maps API
- ❌ **GOOGLE_MAPS_API_KEY**: API key for Maps and Directions
  - Status: ❌ **NOT SET** (needs Google Cloud API key)
  - APIs needed: Maps JavaScript API, Directions API, Distance Matrix API

- ❌ **GOOGLE_PLACES_API_KEY**: API key for Places API (parking)
  - Status: ❌ **NOT SET** (can use same as Maps key)
  - API needed: Places API

### Mobile App (Expo) - Required

#### 1. API Connection
- ❌ **EXPO_PUBLIC_API_URL**: Your Vercel API URL
  - Status: ❌ **NOT SET** (will be set after Vercel deployment)
  - Format: `https://your-project.vercel.app/api`
  - Local dev: `http://localhost:3000/api`

#### 2. Google Maps (Mobile)
- ❌ **EXPO_PUBLIC_GOOGLE_MAPS_API_KEY**: Same as backend Maps key
  - Status: ❌ **NOT SET**
  - Note: Can use same key as backend

- ❌ **EXPO_PUBLIC_GOOGLE_PLACES_API_KEY**: Same as backend Places key
  - Status: ❌ **NOT SET**
  - Note: Can use same key as backend

#### 3. Analytics (Optional)
- ❌ **EXPO_PUBLIC_GOOGLE_ANALYTICS_ID**: Google Analytics tracking ID
  - Status: ❌ **NOT SET** (optional, can skip for now)
  - Format: `G-XXXXXXXXXX` or `UA-XXXXXXXXX-X`

---

## Setup Instructions

### Step 1: Generate JWT Secrets

```bash
# Generate JWT_SECRET
openssl rand -base64 32

# Generate JWT_REFRESH_SECRET
openssl rand -base64 32
```

Save these values - you'll need them for both local `.env` and Vercel.

### Step 2: Google Cloud Setup

#### 2.1 Create Google Cloud Project
1. Go to https://console.cloud.google.com
2. Create new project: "CES Event Navigator"
3. Enable billing (required for Maps API)

#### 2.2 Enable Required APIs
Go to "APIs & Services" > "Library" and enable:
- ✅ Google Calendar API
- ✅ Google Maps JavaScript API
- ✅ Google Maps Directions API
- ✅ Google Maps Distance Matrix API
- ✅ Google Places API
- ✅ Geocoding API

#### 2.3 Create Service Account (for Calendar)
1. Go to "IAM & Admin" > "Service Accounts"
2. Click "Create Service Account"
3. Name: `ces-calendar-sync`
4. Grant role: "Calendar API > Calendar Reader"
5. Click "Create Key" > "JSON"
6. Download the JSON file
7. **Share your private Google Calendar** with the service account email (found in JSON)

#### 2.4 Create API Keys (for Maps)
1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "API Key"
3. Copy the key
4. Click "Restrict Key"
5. Restrict to:
   - Google Maps JavaScript API
   - Google Maps Directions API
   - Google Maps Distance Matrix API
   - Google Places API
   - Geocoding API
6. (Optional) Restrict by HTTP referrer for web, or by app bundle for mobile

#### 2.5 Get Calendar ID
1. Open Google Calendar
2. Go to Settings > Settings for my calendars
3. Select your calendar
4. Scroll to "Integrate calendar"
5. Copy "Calendar ID" (usually an email address)

### Step 3: Configure Local Environment

#### Backend (api/.env)
```bash
cd api
cat > .env << EOF
# Database
NEON_DATABASE_URL=postgresql://user:password@host/database?sslmode=requireser:password@host/database?sslmode=requires-east-1.aws.neon.tech/neondb?sslmode=require

# JWT Secrets (generate with: openssl rand -base64 32)
JWT_SECRET=your-generated-secret-here
JWT_REFRESH_SECRET=your-generated-refresh-secret-here

# Google Calendar
GOOGLE_CALENDAR_SERVICE_ACCOUNT={"type":"service_account","project_id":"...","private_key_id":"...","private_key":"...","client_email":"...","client_id":"...","auth_uri":"...","token_uri":"...","auth_provider_x509_cert_url":"...","client_x509_cert_url":"..."}
GOOGLE_CALENDAR_ID=your-calendar-id@group.calendar.google.com

# Google Maps
GOOGLE_MAPS_API_KEY=your-maps-api-key
GOOGLE_PLACES_API_KEY=your-places-api-key
EOF
```

**Note**: For `GOOGLE_CALENDAR_SERVICE_ACCOUNT`, paste the entire JSON content from the downloaded service account file.

#### Mobile (mobile/.env)
```bash
cd mobile
cat > .env << EOF
# API URL (use localhost for dev, Vercel URL for production)
EXPO_PUBLIC_API_URL=http://localhost:3000/api

# Google Maps (same keys as backend)
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your-maps-api-key
EXPO_PUBLIC_GOOGLE_PLACES_API_KEY=your-places-api-key

# Analytics (optional)
EXPO_PUBLIC_GOOGLE_ANALYTICS_ID=G-XXXXXXXXXX
EOF
```

### Step 4: Configure Vercel Environment Variables

After deploying to Vercel:

```bash
# Set all environment variables
vercel env add NEON_DATABASE_URL production
# Paste: postgresql://user:password@host/database?sslmode=requireser:password@host/database?sslmode=requires-east-1.aws.neon.tech/neondb?sslmode=require

vercel env add JWT_SECRET production
# Paste your generated JWT_SECRET

vercel env add JWT_REFRESH_SECRET production
# Paste your generated JWT_REFRESH_SECRET

vercel env add GOOGLE_CALENDAR_SERVICE_ACCOUNT production
# Paste entire JSON content from service account file

vercel env add GOOGLE_CALENDAR_ID production
# Paste your calendar ID

vercel env add GOOGLE_MAPS_API_KEY production
# Paste your Maps API key

vercel env add GOOGLE_PLACES_API_KEY production
# Paste your Places API key (can be same as Maps)
```

### Step 5: Update Mobile App with Production API URL

After Vercel deployment, update `mobile/.env`:
```bash
EXPO_PUBLIC_API_URL=https://your-project.vercel.app/api
```

---

## Quick Checklist

- [ ] Generate JWT_SECRET and JWT_REFRESH_SECRET
- [ ] Create Google Cloud project
- [ ] Enable all required Google APIs
- [ ] Create service account for Calendar
- [ ] Download service account JSON
- [ ] Share calendar with service account email
- [ ] Create Maps API key
- [ ] Get Calendar ID
- [ ] Create `api/.env` with all backend keys
- [ ] Create `mobile/.env` with all mobile keys
- [ ] Deploy to Vercel
- [ ] Set Vercel environment variables
- [ ] Update mobile `.env` with Vercel URL

---

## Testing Keys

### Test Database Connection
```bash
psql "$NEON_DATABASE_URL" -c "SELECT COUNT(*) FROM access_codes;"
```

### Test Calendar API
```bash
curl -X POST http://localhost:3000/api/calendar/sync \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Test Maps API
The Maps API will be tested when you:
- View the map screen
- Optimize a route
- Search for parking

---

## Security Notes

⚠️ **IMPORTANT**:
- Never commit `.env` files to git (already in `.gitignore`)
- Use different keys for development and production
- Restrict API keys in Google Cloud Console
- Rotate keys if compromised
- Use environment variables, never hardcode keys

---

## Status Summary

| Key | Status | Priority |
|-----|--------|----------|
| NEON_DATABASE_URL | ✅ Configured | Required |
| JWT_SECRET | ❌ Not Set | Required |
| JWT_REFRESH_SECRET | ❌ Not Set | Required |
| GOOGLE_CALENDAR_SERVICE_ACCOUNT | ❌ Not Set | Required |
| GOOGLE_CALENDAR_ID | ❌ Not Set | Required |
| GOOGLE_MAPS_API_KEY | ❌ Not Set | Required |
| GOOGLE_PLACES_API_KEY | ❌ Not Set | Required |
| EXPO_PUBLIC_API_URL | ❌ Not Set | Required (after Vercel) |
| EXPO_PUBLIC_GOOGLE_MAPS_API_KEY | ❌ Not Set | Required |
| EXPO_PUBLIC_GOOGLE_PLACES_API_KEY | ❌ Not Set | Required |
| EXPO_PUBLIC_GOOGLE_ANALYTICS_ID | ❌ Not Set | Optional |

**Overall Status**: ⚠️ **7 of 11 keys missing** (1 configured, 3 optional)


