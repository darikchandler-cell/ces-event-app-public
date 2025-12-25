# Google Cloud Setup - Completed ✅

## Project Information
- **Project ID**: `ces-navigator`
- **Project Number**: `593547347544`

## APIs Enabled ✅
The following APIs have been enabled:
- ✅ Google Calendar API
- ✅ Google Maps JavaScript API (maps-backend)
- ✅ Google Places API (places-backend)
- ✅ Geocoding API (geocoding-backend)
- ✅ Directions API (directions-backend)

## Service Account Created ✅
- **Name**: `ces-calendar-sync`
- **Email**: `ces-calendar-sync@ces-navigator.iam.gserviceaccount.com`
- **Key File**: `config/secrets/ces-calendar-service-account.json`
- **Role**: Calendar Reader (needs calendar sharing - see below)

## API Keys Created ✅
- **Maps API Key**: `REDACTED_GOOGLE_API_KEY`
- **Restricted to**:
  - Maps Backend API
  - Places Backend API
  - Geocoding Backend API
  - Directions Backend API

## Next Steps Required

### 1. Share Your Google Calendar with Service Account
You need to share your private Google Calendar with the service account email so it can read events:

1. Open Google Calendar (https://calendar.google.com)
2. Find your calendar in the left sidebar
3. Click the three dots next to the calendar name → "Settings and sharing"
4. Under "Share with specific people", click "Add people"
5. Add: `ces-calendar-sync@ces-navigator.iam.gserviceaccount.com`
6. Set permission to "See all event details"
7. Click "Send"

**Note**: ✅ Calendar has been shared with the service account.

**Calendar ID**: `g30dkrgn6pdfrfusp1vk2827ng@group.calendar.google.com` ✅ Configured in Vercel

### 2. Set Up Vercel Environment Variables ✅ COMPLETE

#### ✅ All Environment Variables Configured

All Google-related environment variables have been set up for **production, preview, and development** environments:

- ✅ `GOOGLE_CALENDAR_SERVICE_ACCOUNT` - Service account JSON
- ✅ `GOOGLE_CALENDAR_ID` - `g30dkrgn6pdfrfusp1vk2827ng@group.calendar.google.com`
- ✅ `GOOGLE_MAPS_API_KEY` - `REDACTED_GOOGLE_API_KEY`
- ✅ `GOOGLE_PLACES_API_KEY` - `REDACTED_GOOGLE_API_KEY`

#### For Local Development:
Create `api/.env` file:
```bash
GOOGLE_CALENDAR_SERVICE_ACCOUNT='{"type":"service_account",...}'  # Full JSON as string from config/secrets/ces-calendar-service-account.json
GOOGLE_CALENDAR_ID=g30dkrgn6pdfrfusp1vk2827ng@group.calendar.google.com
GOOGLE_MAPS_API_KEY=REDACTED_GOOGLE_API_KEY
GOOGLE_PLACES_API_KEY=REDACTED_GOOGLE_API_KEY
```

Or pull from Vercel:
```bash
cd api
vercel env pull .env.local
```

### 3. Mobile App Environment Variables
Create `mobile/.env` file:
```bash
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=REDACTED_GOOGLE_API_KEY
EXPO_PUBLIC_GOOGLE_PLACES_API_KEY=REDACTED_GOOGLE_API_KEY
```

## Security Notes
⚠️ **Important**:
- The service account key file is stored in `config/secrets/` - **DO NOT commit this to git**
- Add `config/secrets/` to your `.gitignore` if not already there
- The API key is restricted to specific APIs but should still be kept secure
- Consider adding IP restrictions or HTTP referrer restrictions to the API key in Google Cloud Console for additional security

## Testing
After setting up:
1. Test calendar sync: `POST /api/calendar/sync`
2. Test route optimization: `POST /api/routes/optimize`
3. Test parking search: `GET /api/parking/nearby?lat=36.1147&lng=-115.1728`

