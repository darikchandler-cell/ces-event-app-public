# CES Event Navigator - Mobile App

React Native (Expo) mobile app for navigating Las Vegas events with route optimization, location-based features, and offline support.

## Current Status

### ✅ Completed
- Project structure and setup
- Navigation (Stack + Bottom Tabs)
- Authentication screens:
  - Welcome/Onboarding
  - Access Code Entry
  - Email Registration
  - Email Sign In
- Auth service and hooks
- Type definitions
- Constants (colors, config)
- Placeholder tab screens

### 🚧 In Progress
- Installing dependencies
- Main app screens implementation

### 📋 TODO
- EventCard component with color coding
- Events List screen with swipe actions
- Map screen with Google Maps
- Route Planning screen
- Notifications screen
- Settings screen
- Offline storage implementation
- Google Maps integration
- Route optimization logic
- Notification system
- Backend API integration
- Database setup

## Getting Started

### Prerequisites
- Node.js 18+
- Expo CLI
- iOS Simulator (Mac) or Android Emulator

### Installation

```bash
cd mobile
npm install
```

### Running the App

```bash
# Start Expo dev server
npm start

# Run on iOS
npm run ios

# Run on Android
npm run android
```

## Project Structure

```
mobile/
├── app/
│   ├── auth/          # Authentication screens
│   └── tabs/          # Main tab screens
├── components/        # Reusable components
├── services/          # API services
├── hooks/             # Custom React hooks
├── utils/             # Utility functions
├── types/             # TypeScript types
└── constants/         # App constants
```

## Environment Variables

Create a `.env` file in the `mobile` directory:

```
EXPO_PUBLIC_API_URL=http://localhost:3000/api
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_key_here
EXPO_PUBLIC_GOOGLE_PLACES_API_KEY=your_key_here
EXPO_PUBLIC_GOOGLE_ANALYTICS_ID=your_id_here
```

## Features

- **Email-based authentication** with access codes
- **Color-coded events** by Las Vegas Strip zones
- **Route optimization** for multiple events
- **Location-based event finder**
- **Offline support** with caching
- **Notifications** for upcoming events
- **Dark mode** support

## Next Steps

1. Implement EventCard component
2. Build Events List screen
3. Add Google Maps integration
4. Implement route optimization
5. Set up backend API
6. Add offline storage
7. Implement notifications

## Design Reference

Design files are located in `/Users/workstationa/Downloads/CES Event App Design/`


