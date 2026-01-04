# Calendar Sync Troubleshooting

## Current Issue
Sync is returning 404 "Calendar not found" even though:
- ✅ Calendar has "See all event details" permission
- ✅ Code trims whitespace from calendar ID
- ✅ Previously worked (saw all events)

## Possible Causes

### 1. Environment Variable Has Newline
The `GOOGLE_CALENDAR_ID` in Vercel may have a trailing newline that needs manual fixing.

**Fix via Vercel Dashboard:**
1. Go to https://vercel.com/darikchandler-cell/ces-event-app/settings/environment-variables
2. Find `GOOGLE_CALENDAR_ID` for Production
3. Edit and ensure it's exactly: `g30dkrgn6pdfrfusp1vk2827ng@group.calendar.google.com` (no newline)
4. Save and redeploy

### 2. Calendar ID Changed
The calendar ID might have changed. Verify:
1. Go to Google Calendar
2. Find the calendar
3. Settings → Calendar ID
4. Compare with what's in Vercel

### 3. Service Account Lost Access
Even though permission shows, it might have been revoked:
1. Go to Google Calendar
2. Settings → Share with specific people
3. Verify `ces-calendar-sync@ces-navigator.iam.gserviceaccount.com` is listed
4. If not, re-add with "See all event details"

### 4. Calendar Was Deleted/Recreated
If the calendar was deleted and recreated, the ID would be different.

## Test Steps

1. **Verify Calendar ID**:
   ```bash
   # Should be exactly this (no newline):
   g30dkrgn6pdfrfusp1vk2827ng@group.calendar.google.com
   ```

2. **Test Sync**:
   ```bash
   curl -X GET "https://ces-event-app-makersdarik.vercel.app/api/calendar/sync" \
     -H "x-vercel-cron: 1"
   ```

3. **Check Logs**:
   ```bash
   vercel logs --follow
   # Look for "Calendar ID had whitespace" message
   ```

4. **Check Stats**:
   ```bash
   curl https://ces-event-app-makersdarik.vercel.app/api/calendar/stats
   ```

## Next Steps
1. Manually update the environment variable in Vercel dashboard (remove any newlines)
2. Verify calendar ID is correct
3. Re-test sync
4. Check Vercel function logs for detailed error messages


