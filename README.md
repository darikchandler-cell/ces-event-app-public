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

See [SETUP.md](./SETUP.md) for detailed setup instructions.

### Prerequisites

- Node.js 18+
- Neon CLI (installed)
- Vercel CLI (installed)
- Expo CLI

### Quick Setup

1. **Database Setup**
   ```bash
   neon auth
   neon projects create ces-event-navigator
   neon migrations apply database/migrations/001_initial_schema.sql
   ```

2. **Backend Setup**
   ```bash
   cd api
   npm install
   vercel login
   vercel link
   vercel env add NEON_DATABASE_URL
   ```

3. **Mobile App Setup**
   ```bash
   cd mobile
   npm install
   # Create .env file with API URL
   npm start
   ```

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
cd api
vercel dev
```

### Database
```bash
neon query "SELECT * FROM users"
```

## Deployment

### Backend
```bash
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

## License

Private project - All rights reserved


