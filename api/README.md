# Vercel API Setup

## Prerequisites

1. Install Vercel CLI (already installed)
2. Create a Vercel account at https://vercel.com
3. Link your project

## Setup Steps

### 1. Initialize Vercel Project

```bash
# Login to Vercel
vercel login

# Link project (run from project root)
vercel link

# Or create new project
vercel
```

### 2. Install Dependencies

```bash
cd api
npm install
```

### 3. Set Environment Variables

```bash
# Set all required environment variables
vercel env add NEON_DATABASE_URL
vercel env add GOOGLE_CALENDAR_SERVICE_ACCOUNT
vercel env add GOOGLE_CALENDAR_ID
vercel env add GOOGLE_MAPS_API_KEY
vercel env add GOOGLE_PLACES_API_KEY
vercel env add JWT_SECRET
vercel env add JWT_REFRESH_SECRET

# For local development, create .env file
cp .env.example .env
# Then edit .env with your values
```

### 4. Local Development

```bash
# Run local dev server
vercel dev

# API will be available at http://localhost:3000/api
```

### 5. Deploy

```bash
# Deploy to preview
vercel deploy

# Deploy to production
vercel deploy --prod
```

## API Endpoints

### Authentication
- `POST /api/auth/verify-code` - Verify access code
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Sign in user
- `GET /api/auth/verify` - Verify JWT token
- `POST /api/auth/refresh` - Refresh access token using refresh token

### Calendar (to be implemented)
- `GET /api/calendar/events` - Get events
- `POST /api/calendar/sync` - Manual calendar sync (requires auth)
- `GET /api/calendar/sync` - Automated calendar sync (called by cron jobs)

### Routes (to be implemented)
- `POST /api/routes/optimize` - Optimize route
- `GET /api/routes/nearby` - Find nearby events

## Project Structure

```
api/
├── auth/              # Authentication endpoints
├── calendar/          # Calendar sync endpoints
├── routes/            # Route optimization endpoints
├── admin/             # Admin endpoints
└── utils/             # Shared utilities
```

## Environment Variables

Required environment variables (set in Vercel dashboard):

- `NEON_DATABASE_URL` - Neon PostgreSQL connection string
- `GOOGLE_CALENDAR_SERVICE_ACCOUNT` - Google service account JSON
- `GOOGLE_CALENDAR_ID` - Google Calendar ID
- `GOOGLE_MAPS_API_KEY` - Google Maps API key
- `GOOGLE_PLACES_API_KEY` - Google Places API key
- `JWT_SECRET` - JWT signing secret
- `JWT_REFRESH_SECRET` - JWT refresh token secret


