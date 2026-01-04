# Production Fix: Only 12 Events Showing

## Issue
Production mobile app is showing only 12 events instead of 163, even though:
- Database has 163 events confirmed
- User has 0 skipped events
- API should return all events by default

## Root Cause Analysis

### Possible Causes:
1. **API returning incorrect total**: API might be reporting `total: 12` instead of `total: 163`
2. **Pagination stopping early**: Mobile app stops pagination when it sees `total: 12`
3. **Limit issue**: API might be limiting results to 12 despite limit=500 parameter
4. **Cache issue**: Mobile app might be using stale cached data

## Fix Applied

### Mobile App Fix (`mobile/hooks/useEvents.ts`)
Added logic to detect when API incorrectly returns only 12 events:
- If API returns exactly 12 events with `limit=500`, continue fetching more pages
- Don't trust `total: 12` if we requested 500 events
- Force pagination to continue even if API says `hasMore: false`
- Try up to 5 pages to get all events

### Code Changes:
```typescript
// If we requested limit=500 but only got 12 events, this is suspicious
if (limit === 500 && response.events.length === 12 && totalEvents === 12 && allEvents.length === 12) {
  console.error(`[useEvents] ❌ CRITICAL: Got exactly 12 events with limit=500 and total=12. This is likely a bug.`);
  console.error(`[useEvents] Attempting to fetch page 2 anyway to get all events...`);
  // Force continue to next page - don't trust the total
  currentPage++;
  if (currentPage <= 5) {
    continue; // Try up to 5 pages
  }
}
```

## Verification Steps

1. **Check Production API Stats**:
   ```bash
   curl https://ces-event-app-makersdarik.vercel.app/api/calendar/stats | jq '.total'
   # Should return: 163
   ```

2. **Check Mobile App Logs**:
   Look for these log messages:
   - `[useEvents] CRITICAL: Got exactly 12 events with limit=500`
   - `[useEvents] Attempting to fetch page 2 anyway`
   - `[useEvents] Fetched X total events across Y page(s)`

3. **Clear Cache and Refresh**:
   - Pull down to refresh on Events List screen
   - Or go to Settings → Clear Cache
   - Restart the app

## Expected Behavior After Fix

- Mobile app should fetch all 163 events across multiple pages
- Even if API incorrectly reports `total: 12`, app will continue fetching
- App will try up to 5 pages to get all events
- Console logs will show pagination attempts

## Next Steps

1. **Deploy the fix** (already committed and pushed)
2. **Wait for Vercel deployment** (auto-deploys from GitHub)
3. **Test in production**:
   - Clear app cache
   - Pull to refresh
   - Verify all 163 events appear
4. **Check logs** to see if pagination is working correctly

## If Issue Persists

If you still see only 12 events after the fix:

1. **Check API logs** in Vercel dashboard:
   - Look for `[events.ts]` log messages
   - Check if `limit` is being set to 12
   - Check if `total` is being calculated incorrectly

2. **Check mobile app logs**:
   - Look for pagination messages
   - Check if app is continuing to fetch pages
   - Verify `limit=500` is being sent

3. **Test API directly** (requires auth token):
   ```bash
   curl -H "Authorization: Bearer <token>" \
     "https://ces-event-app-makersdarik.vercel.app/api/calendar/events?limit=500&includeSkipped=true" | \
     jq '{total: .total, count: .count, events: .events | length}'
   ```

## Status

✅ **Fix committed and pushed to GitHub**
⏳ **Waiting for Vercel deployment**
⏳ **Needs testing in production**

