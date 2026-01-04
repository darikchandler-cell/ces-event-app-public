# Deployment Checklist for 163 Events Fix

## Code Changes Summary
All code changes are complete and correct:
- ✅ API defaults to including skipped events
- ✅ Frontend defaults to `showSkippedEvents = true`
- ✅ API service always appends `includeSkipped=true`
- ✅ Comprehensive logging added

## Deployment Steps

### 1. Deploy to Vercel
```bash
vercel deploy --prod
```
OR push to GitHub if auto-deploy is enabled

### 2. Verify Deployment
- Check Vercel dashboard for successful deployment
- Wait for "Ready" status (usually 1-2 minutes)
- Note the deployment URL

### 3. Test Diagnostic Endpoint
```bash
curl https://your-vercel-url.vercel.app/api/calendar/diagnostic
```
Check response for:
- `totalEvents`: Should be 163
- `skippedEvents.skippedByUser`: Shows which users have skipped events
- `skippedEvents.totalSkipped`: Total skipped events count

### 4. Clear App Cache
- Force close mobile app
- Clear app data (Settings → Apps → CES Event App → Clear Data)
- OR reinstall the app

### 5. Test Events Page
- Open app and log in
- Navigate to Events page
- Pull down to refresh
- Verify all 163 events are displayed

### 6. Check Vercel Logs
Go to Vercel Dashboard → Your Project → Functions → `calendar/events` → Logs

Look for:
- `[events.ts] ========== CRITICAL FIX LOG ==========`
- `[events.ts] ✅ INCLUDING ALL EVENTS` (should appear)
- `[events.ts] ========== CRITICAL DIAGNOSTIC ==========`
  - `Total events in database: 163`
  - `Events matching filters: 163` (if fix works)
  - `Events filtered out: 0` (if fix works)

## Troubleshooting

### If only 12 events show:
1. **Check Vercel logs** - Look for `⚠️ FILTERING OUT` message
   - If present: API is still excluding skipped events
   - Solution: Verify deployment completed, check for cached code

2. **Check diagnostic endpoint** - Look for `skippedEvents.skippedByUser`
   - If a user has 151 skipped events: This is expected, fix should include them
   - Solution: Verify `includeSkipped=true` is being passed

3. **Check frontend logs** - Look for `[API] getEvents: includeSkipped=`
   - Should show `includeSkipped=true`
   - If `false`: Frontend state might be wrong

### If logs show `✅ INCLUDING ALL EVENTS` but only 12 show:
- Check pagination: Frontend might not be fetching all pages
- Check frontend filtering: EventsListScreen might have additional filters
- Check cache: App might be using cached data

## Expected Behavior After Fix

- **Default**: All 163 events visible
- **Toggle "Show Skipped Events" OFF**: Only 12 events (non-skipped) visible
- **Toggle "Show Skipped Events" ON**: All 163 events visible again


