# Calendar Sync Setup

This app continuously syncs with Google Calendar to keep events up-to-date.

## How It Works

### Backend Automatic Sync (Vercel Cron)
- **Schedule**: Every 15 minutes
- **Endpoint**: `GET /api/calendar/sync`
- **Configuration**: Defined in `vercel.json` with cron schedule `*/15 * * * *`
- **Authentication**: Uses Vercel's built-in cron authentication header

### Frontend Automatic Sync
- **Interval**: Every 15 minutes (configurable in `mobile/constants/config.ts`)
- **Trigger**: Automatically syncs when:
  1. App starts
  2. App comes to foreground
  3. Every 15 minutes while app is active
- **Location**: `mobile/hooks/useEvents.ts`

## Manual Sync

Users can manually trigger a sync:
- **Mobile**: Settings screen → "Sync Calendar" button
- **API**: `POST /api/calendar/sync` (requires authentication)

## Configuration

### Backend (Vercel)
The cron job is configured in `vercel.json`:
```json
{
  "crons": [
    {
      "path": "/api/calendar/sync",
      "schedule": "*/15 * * * *"
    }
  ]
}
```

### Frontend
Sync interval is configured in `mobile/constants/config.ts`:
```typescript
calendarSyncInterval: 15 * 60 * 1000, // 15 minutes
```

## What Gets Synced

- **New events**: Events added to Google Calendar
- **Updated events**: Changes to existing events (title, location, time, description)
- **Event metadata**: 
  - Strip zone (north/central/south/off-strip)
  - Geocoded coordinates (lat/lng)
  - Location and address

## Creating Events

Users can create new events that sync back to Google Calendar:

- **API Endpoint**: `POST /api/calendar/create`
- **Authentication**: Requires Bearer token (user must be logged in)
- **Request Body**:
  ```json
  {
    "title": "Event Title",
    "location": "Event Location (optional)",
    "startTime": "2024-01-15T10:00:00Z",
    "endTime": "2024-01-15T12:00:00Z",
    "description": "Event description (optional)"
  }
  ```
- **Response**: Returns created event with database ID and Google Calendar event ID
- **Features**:
  - Automatically geocodes location
  - Determines strip zone
  - Creates event in Google Calendar
  - Stores event in database
  - Returns Google Calendar URL

## Sync Process

1. Fetches events from Google Calendar (next 30 days)
2. For each event:
   - Determines strip zone from location
   - Geocodes location to get coordinates
   - Updates existing event or creates new one
3. Returns sync statistics (synced, updated, errors)

## Monitoring

Check sync status:
- **Backend logs**: Vercel function logs show sync results
- **Frontend**: Last sync time displayed in app
- **API response**: Returns `{ success, synced, updated, errors, total }`

## Service Account Permissions

The Google Calendar service account needs the following permissions:

### For Reading Events (Sync)
- **Permission**: "See all event details" (read-only)
- **Scope**: `https://www.googleapis.com/auth/calendar.readonly`

### For Creating Events
- **Permission**: "Make changes to events" (read/write)
- **Scope**: `https://www.googleapis.com/auth/calendar`
- **Note**: To enable event creation, update the service account permissions in Google Calendar settings

### Setting Up Permissions

1. Go to Google Calendar settings
2. Find "Share with specific people"
3. Add the service account email (from `GOOGLE_CALENDAR_SERVICE_ACCOUNT`)
4. Set permission to "Make changes to events" for full functionality
5. Or set to "See all event details" if you only need read access

## Troubleshooting

### Sync Not Working
1. Check Google Calendar service account is configured
2. Verify calendar ID is correct
3. Ensure service account has access to calendar
4. Check Vercel function logs for errors

### Events Not Updating
1. Check if sync is running (check logs)
2. Verify events exist in Google Calendar
3. Check database for synced events
4. Ensure frontend is refreshing after sync

### Event Creation Failing
1. Verify service account has "Make changes to events" permission
2. Check that `GOOGLE_CALENDAR_SERVICE_ACCOUNT` is properly configured
3. Ensure `GOOGLE_CALENDAR_ID` is correct
4. Check API logs for specific error messages
5. Verify user is authenticated (valid Bearer token)


