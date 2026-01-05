# Calendar Sync Setup

This app continuously syncs with multiple Google Calendars to keep events up-to-date.

## How It Works

### Multi-Calendar Support
The app supports syncing from multiple Google Calendars:
- **Calendar 1**: Synced to `events` table (primary calendar)
- **Calendar 2**: Synced to `events_calendar2` table (secondary calendar)
- Events from both calendars are merged when querying via the API
- Each calendar syncs independently and stores events in separate tables

### Backend Automatic Sync (Vercel Cron)
- **Schedule**: Every 15 minutes
- **Endpoint**: `GET /api/calendar/sync`
- **Configuration**: Defined in `vercel.json` with cron schedule `*/15 * * * *`
- **Authentication**: Uses Vercel's built-in cron authentication header
- **Behavior**: Syncs both calendars sequentially (if configured)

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

### Environment Variables

#### Required
- `GOOGLE_CALENDAR_SERVICE_ACCOUNT`: JSON string of service account credentials
- `GOOGLE_CALENDAR_ID`: Calendar ID for primary calendar (synced to `events` table)

#### Optional
- `GOOGLE_CALENDAR_ID_2`: Calendar ID for secondary calendar (synced to `events_calendar2` table)
  - If not set, only calendar 1 will be synced
  - Example: `497c64808121f25f765e9c040a54a3217153cebfabf88f9331ace0fdcf138d1c@group.calendar.google.com`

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

1. Syncs Calendar 1 (if `GOOGLE_CALENDAR_ID` is set):
   - Fetches events from Google Calendar (next 180 days)
   - Stores in `events` table
   - Returns sync statistics for calendar 1
2. Syncs Calendar 2 (if `GOOGLE_CALENDAR_ID_2` is set):
   - Fetches events from Google Calendar (next 180 days)
   - Stores in `events_calendar2` table
   - Returns sync statistics for calendar 2
3. For each event in both calendars:
   - Determines strip zone from location
   - Geocodes location to get coordinates
   - Updates existing event or creates new one
4. Returns combined sync statistics from both calendars

### Sync Response Format
```json
{
  "success": true,
  "synced": 10,
  "updated": 5,
  "errors": 0,
  "total": 15,
  "dbTotal": 150,
  "calendars": {
    "calendar1": {
      "synced": 5,
      "updated": 3,
      "errors": 0,
      "total": 8,
      "dbTotal": 100
    },
    "calendar2": {
      "synced": 5,
      "updated": 2,
      "errors": 0,
      "total": 7,
      "dbTotal": 50
    }
  }
}
```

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

For each calendar you want to sync:

1. Go to Google Calendar settings
2. Find "Share with specific people"
3. Add the service account email (from `GOOGLE_CALENDAR_SERVICE_ACCOUNT`)
4. Set permission to "Make changes to events" for full functionality
5. Or set to "See all event details" if you only need read access
6. Repeat for Calendar 2 if using `GOOGLE_CALENDAR_ID_2`

**Note**: The service account must have access to each calendar you configure. If calendar 2 is not shared with the service account, sync will fail for that calendar but calendar 1 will continue to work.

## Database Schema

### Events Tables
- `events`: Stores events from Calendar 1 (`GOOGLE_CALENDAR_ID`)
- `events_calendar2`: Stores events from Calendar 2 (`GOOGLE_CALENDAR_ID_2`)
- Both tables have identical schemas
- Events are merged when querying via the API (UNION query)

### User Preferences
- `user_skipped_events`: Works with events from both tables (event IDs are UUIDs, unique across tables)
- `user_starred_events`: Works with events from both tables

## Troubleshooting

### Sync Not Working
1. Check Google Calendar service account is configured
2. Verify calendar IDs are correct (`GOOGLE_CALENDAR_ID` and optionally `GOOGLE_CALENDAR_ID_2`)
3. Ensure service account has access to both calendars (if using calendar 2)
4. Check Vercel function logs for errors
5. Verify both calendars are shared with the service account email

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


