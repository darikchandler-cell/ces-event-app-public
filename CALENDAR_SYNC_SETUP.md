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


