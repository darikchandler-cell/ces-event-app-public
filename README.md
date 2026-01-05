# CES Event Navigator

A mobile app for navigating Las Vegas events with route optimization, location-based features, and offline support.

## Project Structure

```
ces-event-app/
├── mobile/              # React Native (Expo) mobile app
├── api/                 # Vercel serverless API
├── database/            # Neon database migrations
├── config/              # Configuration files
└── SETUP.md            # Complete setup guide
```

## Quick Start

### For Local Development

**✅ Verified and Ready!**

**Quick start:**
```bash
./start-local.sh
```

**Or verify first:**
```bash
./scripts/verify-local-setup.sh
./start-local.sh
```

See [README_LOCAL.md](./README_LOCAL.md) for complete local development guide.

### For Production Setup

See [SETUP.md](./SETUP.md) for detailed production setup instructions.

### Prerequisites

- Node.js 18+
- Vercel CLI (installed)
- Expo CLI (installed with mobile dependencies)

## Features

- ✅ Email-based authentication with access codes
- ✅ Color-coded events by Las Vegas Strip zones
- ✅ Route optimization for multiple events
- ✅ Location-based event finder
- ✅ Offline support with caching
- ✅ Notifications for upcoming events
- ✅ Dark mode support
- ✅ Automatic error reporting with email & GitHub issue creation

## Tech Stack

### Mobile
- React Native (Expo)
- TypeScript
- React Navigation
- Expo Location
- Expo Notifications
- React Native Maps

### Backend
- Vercel Serverless Functions
- Neon PostgreSQL
- Google Calendar API
- Google Maps API
- JWT Authentication

## Development

### Mobile App
```bash
cd mobile
npm start
```

### API (Local)
```bash
# Quick start
./start-api.sh

# Or manually
cd api
vercel dev --listen 3000
```

**Verify localhost is working:**
```bash
./scripts/verify-localhost.sh
```

See [LOCALHOST_CONFIRMED.md](./LOCALHOST_CONFIRMED.md) for detailed localhost setup.

### Database
```bash
neon query "SELECT * FROM users"
```

## Deployment

### Backend

**⚠️ Important: Vercel Function Limit**

Before deploying, validate function count:
```bash
npm run validate:vercel
```

The Vercel Hobby plan has a **12 function limit**. Current count: **10 functions** ✅

See [DEPLOYMENT_LIMITS.md](./DEPLOYMENT_LIMITS.md) for details.

**Deploy:**
```bash
npm run predeploy  # Validates before deploying
cd api
vercel deploy --prod
```

### Mobile App
```bash
cd mobile
eas build --platform ios
eas build --platform android
```

## Documentation

- [Setup Guide](./SETUP.md)
- [Database README](./database/README.md)
- [API README](./api/README.md)
- [Mobile README](./mobile/README.md)
- [Design Prompt](./FIGMA_DESIGN_PROMPT.md)
- [Error Reporting Setup](./ERROR_REPORTING_SETUP.md) - Automatic bug detection & reporting
- [Error Reporting Quick Start](./ERROR_REPORTING_QUICK_START.md) - 5-minute setup guide
- [Deployment Limits](./DEPLOYMENT_LIMITS.md) - Vercel function limits and validation

## License

Private project - All rights reserved


