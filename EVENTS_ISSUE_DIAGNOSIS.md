# Events Not Loading - Diagnosis Report

## Issue Summary
The mobile app loads but shows no events. The database is empty because calendar sync is failing.

## Root Cause
The calendar sync endpoint (`/api/calendar/sync`) is returning "Failed to sync calendar" error, which means:
- No events are being synced from Google Calendar to the database
- The events endpoint returns an empty array (0 events)
- Mobile app correctly shows no data because database is empty

## What Was Fixed ✅
1. **Mobile App API URL**: Changed default from `localhost:3000` to production URL `https://ces-event-app-makersdarik.vercel.app/api`
2. **Error Messages**: Improved calendar sync error handling to provide more specific error messages
3. **Code Deployed**: All fixes have been committed and pushed to GitHub

## Current Status
- ✅ Environment variables configured in Vercel (Production)
  - `GOOGLE_CALENDAR_SERVICE_ACCOUNT` - Set
  - `GOOGLE_CALENDAR_ID` - Set to `g30dkrgn6pdfrfusp1vk2827ng@group.calendar.google.com`
  - `GOOGLE_MAPS_API_KEY` - Set
- ✅ API endpoints responding correctly
- ✅ Authentication working
- ❌ Calendar sync failing with generic error

## Next Steps to Fix

### 1. Check Google Calendar Permissions
The service account `ces-calendar-sync@ces-navigator.iam.gserviceaccount.com` needs access to the calendar:

1. Open Google Calendar: https://calendar.google.com
2. Find calendar: `g30dkrgn6pdfrfusp1vk2827ng@group.calendar.google.com`
3. Click three dots → "Settings and sharing"
4. Under "Share with specific people", verify:
   - `ces-calendar-sync@ces-navigator.iam.gserviceaccount.com` is listed
   - Permission is set to "See all event details"
5. If not listed, add it and set permission to "See all event details"

### 2. Verify Calendar Has Events
1. Open the calendar in Google Calendar
2. Check if there are any events scheduled for the next 30 days
3. If no events exist, add a test event to verify sync works

### 3. Test Calendar Sync Manually
After verifying permissions and events:

```bash
# Get auth token
TOKEN=$(curl -s -X POST https://ces-event-app-makersdarik.vercel.app/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","accessCode":"ERIC2026"}' | jq -r '.token')

# Test calendar sync
curl -X POST https://ces-event-app-makersdarik.vercel.app/api/calendar/sync \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{}'

# Check events
curl https://ces-event-app-makersdarik.vercel.app/api/calendar/events \
  -H "Authorization: Bearer $TOKEN"
```

### 4. Check Vercel Logs
If sync still fails, check Vercel deployment logs for detailed error messages:

```bash
vercel logs
```

Look for:
- Google Calendar API errors
- Permission denied errors
- Authentication errors
- Database connection errors

## Expected Behavior After Fix
1. Calendar sync should return: `{"success": true, "synced": X, "updated": Y, "errors": 0, "total": Z}`
2. Events endpoint should return events: `{"events": [...], "count": N}`
3. Mobile app should display events after refresh

## Files Changed
- `mobile/constants/config.ts` - Updated API URL default
- `api/calendar/sync.ts` - Improved error handling

## Testing
After fixing calendar sync:
1. Test sync endpoint manually (see above)
2. Verify events appear in database
3. Test mobile app - should show events after login
4. Verify events refresh correctly

