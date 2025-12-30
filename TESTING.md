# Testing Guide

## Quick Start

### Mobile App
```bash
cd mobile
npm start
# Then press 'i' for iOS or 'a' for Android
```

### Backend API (Local)
```bash
cd api
vercel dev
```

## Test Checklist

### ✅ Authentication Flow
1. **Welcome Screen**
   - [ ] App opens to welcome screen
   - [ ] "Get Started" button navigates to access code screen

2. **Access Code Entry**
   - [ ] Can enter access code
   - [ ] Invalid code shows error
   - [ ] Valid code navigates to registration

3. **Registration**
   - [ ] Can enter email
   - [ ] Email validation works
   - [ ] Registration creates account
   - [ ] Navigates to main app

4. **Sign In**
   - [ ] Can sign in with email
   - [ ] Invalid email shows error
   - [ ] Valid email navigates to main app

### ✅ Events List
1. **Loading**
   - [ ] Shows loading indicator
   - [ ] Loads events from API
   - [ ] Falls back to cache if offline

2. **Display**
   - [ ] Events show with correct colors by zone
   - [ ] Time displays correctly
   - [ ] Location shows correctly
   - [ ] Zone badges display correctly

3. **Interactions**
   - [ ] Tap event opens detail screen
   - [ ] Swipe left skips event
   - [ ] Swipe right adds to route
   - [ ] Pull to refresh works

4. **Search**
   - [ ] Search bar filters events
   - [ ] Zone filters work
   - [ ] Date filters work

### ✅ Map Screen
1. **Display**
   - [ ] Map loads with Las Vegas center
   - [ ] Events show as markers
   - [ ] Markers colored by zone
   - [ ] User location shows

2. **Interactions**
   - [ ] Tap marker selects event
   - [ ] Selected events show in bottom sheet
   - [ ] Can remove events from selection
   - [ ] Optimize route button works
   - [ ] Route line displays after optimization

3. **Navigation**
   - [ ] "Find Next Event" works
   - [ ] "Start Navigation" opens Maps app

### ✅ Route Planning
1. **Selection**
   - [ ] Can select events with checkboxes
   - [ ] Quick select by zone works
   - [ ] Selected count updates

2. **Optimization**
   - [ ] Optimize button works
   - [ ] Shows route summary
   - [ ] Displays time and distance
   - [ ] Shows efficiency savings

3. **Conflicts**
   - [ ] Detects overlapping events
   - [ ] Shows conflict warning
   - [ ] Can resolve conflicts
   - [ ] Conflict resolution screen works

### ✅ Notifications
1. **Permissions**
   - [ ] Requests notification permission
   - [ ] Handles denied permission gracefully

2. **Scheduling**
   - [ ] Schedules notifications for events
   - [ ] Respects user preference (minutes before)
   - [ ] Cancels when event skipped

3. **Display**
   - [ ] Shows upcoming notifications
   - [ ] Shows notification history
   - [ ] Can adjust timing

### ✅ Settings
1. **Account**
   - [ ] Shows user email
   - [ ] Sign out works

2. **Preferences**
   - [ ] Notification toggle works
   - [ ] Location toggle works
   - [ ] Can adjust notification timing
   - [ ] Can adjust proximity radius

3. **Data**
   - [ ] Shows last sync time
   - [ ] Sync now works
   - [ ] Clear cache works

### ✅ Offline Mode
1. **Caching**
   - [ ] Events cached locally
   - [ ] Cache persists after app restart
   - [ ] Shows offline indicator

2. **Sync**
   - [ ] Syncs when online
   - [ ] Updates cache
   - [ ] Handles sync errors

## Known Issues

1. **TypeScript Navigation Types**: Some navigation calls need proper typing
2. **Notification Trigger**: Date trigger needs proper type
3. **Zone Color Type**: Map screen needs zone type assertion

## Environment Setup

### Required Environment Variables

**Mobile (.env)**
```
EXPO_PUBLIC_API_URL=http://localhost:3000/api
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_key
EXPO_PUBLIC_GOOGLE_PLACES_API_KEY=your_key
EXPO_PUBLIC_GOOGLE_ANALYTICS_ID=your_id
```

**API (.env)**
```
NEON_DATABASE_URL=your_neon_url
JWT_SECRET=your_secret
JWT_REFRESH_SECRET=your_refresh_secret
GOOGLE_CALENDAR_SERVICE_ACCOUNT=your_service_account_json
GOOGLE_CALENDAR_ID=your_calendar_id
GOOGLE_MAPS_API_KEY=your_key
```

## Next Steps

1. Fix remaining TypeScript errors
2. Test on physical devices
3. Deploy backend to Vercel
4. Set up Neon database
5. Test end-to-end flow
6. Add error boundaries
7. Add loading states
8. Polish UI/UX


