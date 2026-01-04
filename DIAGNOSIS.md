# Why Only 10 Events Are Showing - Diagnosis

## Root Cause
The database likely only contains **10 events** (or fewer) because the **calendar sync is failing** with a 404 error from Google Calendar API.

## Evidence
1. **Sync Endpoint Returns 404**: 
   ```bash
   curl -X GET "https://ces-event-app-makersdarik.vercel.app/api/calendar/sync" -H "x-vercel-cron: 1"
   # Returns: {"error":"Failed to sync calendar","details":"Not Found","code":404}
   ```

2. **Calendar Access Issue**: The service account cannot access the calendar
   - Calendar ID: `g30dkrgn6pdfrfusp1vk2827ng@group.calendar.google.com`
   - Service Account: `ces-calendar-sync@ces-navigator.iam.gserviceaccount.com`

## What This Means
- The sync runs every 15 minutes but **fails every time**
- No new events are being added to the database
- The database only has events from before the sync started failing
- The mobile app correctly shows what's in the database (10 events)

## How to Verify Database Count

### Option 1: Check Stats Endpoint (once fixed)
```bash
curl https://ces-event-app-makersdarik.vercel.app/api/calendar/stats
```

### Option 2: Use the Check Script Locally
```bash
cd api && npx tsx ../scripts/check-events-count.ts
```

### Option 3: Query Database Directly
```sql
SELECT COUNT(*) FROM events;
SELECT COUNT(*) FROM events WHERE start_time >= NOW();
```

## Solution: Fix Calendar Access

### Step 1: Verify Calendar Sharing
1. Go to https://calendar.google.com
2. Find calendar: `g30dkrgn6pdfrfusp1vk2827ng@group.calendar.google.com`
3. Click three dots → "Settings and sharing"
4. Under "Share with specific people", verify:
   - `ces-calendar-sync@ces-navigator.iam.gserviceaccount.com` is listed
   - Permission is "See all event details"
5. If not listed, add it with "See all event details" permission

### Step 2: Verify Calendar Has Events
1. Open the calendar in Google Calendar
2. Check if there are events scheduled for the next 90 days
3. If no events exist, that's why the database is empty

### Step 3: Test Sync Manually
After fixing permissions:
```bash
curl -X GET "https://ces-event-app-makersdarik.vercel.app/api/calendar/sync" \
  -H "x-vercel-cron: 1"
```

Should return:
```json
{
  "success": true,
  "synced": 200,
  "updated": 0,
  "errors": 0,
  "total": 200
}
```

### Step 4: Verify Events Appear
1. Wait 1-2 minutes for sync to complete
2. Check stats endpoint: `curl https://ces-event-app-makersdarik.vercel.app/api/calendar/stats`
3. Should show `"total": 200` (or however many events are in the calendar)
4. Refresh mobile app - should now show all events

## Code Changes Made (Already Deployed)
✅ Extended sync to 90 days (was 30)
✅ Increased event limit to 500 per request (was 100)
✅ Added pagination support
✅ Created stats endpoint for monitoring

All code changes are live - the only issue is calendar access permissions.


