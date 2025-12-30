# Scripts Documentation

## Available Scripts

### Setup
```bash
npm run setup
# or
./scripts/setup.sh
```
- Checks Node.js version
- Verifies required tools (Expo, Vercel, Neon CLI)
- Installs dependencies for mobile and API
- Creates .env.example files
- Sets up logs directory

### Start Development
```bash
npm start
# or
./scripts/start.sh
```
- Starts API server in background (logs to `logs/api.log`)
- Starts mobile app with Expo
- Both run concurrently

### Run Tests
```bash
npm test
# or
./scripts/test.sh
```
- Type checks mobile app
- Type checks API
- Runs linting (if ESLint installed)
- Shows summary of errors

### Build for Production
```bash
npm run build          # Build both iOS and Android
npm run build:ios      # Build iOS only
npm run build:android  # Build Android only
# or
./scripts/build.sh [ios|android|all]
```
- Compiles TypeScript
- Builds with EAS for App Store/Play Store

### Individual Commands
```bash
npm run mobile:start      # Start mobile app only
npm run mobile:ios       # Start iOS simulator
npm run mobile:android    # Start Android emulator
npm run api:dev          # Start API dev server
npm run api:deploy       # Deploy API to Vercel
npm run db:migrate       # Run database migrations
npm run db:seed          # Seed access codes
npm run lint             # Lint all code
npm run type-check       # Type check all code
```

## Script Files

### `scripts/setup.sh`
- Initial project setup
- Dependency installation
- Environment file creation

### `scripts/start.sh`
- Concurrent server startup
- Background API process
- Expo development server

### `scripts/test.sh`
- TypeScript compilation checks
- Linting verification
- Error reporting

### `scripts/build.sh`
- Production builds
- Platform-specific builds
- EAS integration

## Environment Setup

Before running scripts, ensure:
1. Node.js 18+ installed
2. Expo CLI installed (`npm install -g expo-cli`)
3. Vercel CLI installed (`npm install -g vercel`)
4. Neon CLI installed (`brew install neon` or `npm install -g neon-cli`)
5. Environment variables configured (see `.env.example` files)

## Troubleshooting

### Scripts not executable
```bash
chmod +x scripts/*.sh
```

### Permission denied
```bash
# Make scripts executable
chmod +x scripts/*.sh
```

### Dependencies not found
```bash
npm run setup
```

### Type errors
```bash
npm run type-check
# Fix errors shown
```


