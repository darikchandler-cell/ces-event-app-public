# Event Count Comparison API

## ✅ Created New Endpoint

**Endpoint**: `GET /api/calendar/compare-counts`

**Purpose**: Compare event counts between database and Google Calendar to detect sync issues and bugs.

## What It Does

1. **Gets Database Count**
   - Queries `SELECT COUNT(*) FROM events`
   - Returns total events in database

2. **Gets Google Calendar Count**
   - Connects to Google Calendar API
   - Fetches all events (with pagination)
   - Counts total events in Google Calendar

3. **Compares Counts**
   - Calculates difference
   - Identifies which has more events
   - Shows specific discrepancies

4. **Provides Recommendations**
   - If Google has more → Run sync
   - If DB has more → Check for deleted events
   - If counts match → All good!

## Response Format

```json
{
  "database": {
    "count": 163,
    "sample": [
      {
        "googleEventId": "...",
        "title": "Event Name",
        "startTime": "2025-01-15T10:00:00Z"
      }
    ]
  },
  "googleCalendar": {
    "count": 163,
    "error": null,
    "sample": [...]
  },
  "comparison": {
    "difference": 0,
    "hasDifference": false,
    "dbHasMore": false,
    "googleHasMore": false,
    "status": "✅ Counts match"
  },
  "discrepancies": {
    "inDbNotInGoogle": [],
    "inGoogleNotInDb": []
  },
  "recommendations": [
    "Counts match - no action needed"
  ]
}
```

## How to Test

### Option 1: Browser
```
https://ces-event-app-makersdarik.vercel.app/api/calendar/compare-counts
```

### Option 2: CLI Script
```bash
./scripts/test-count-comparison.sh
```

### Option 3: Manual curl
```bash
curl https://ces-event-app-makersdarik.vercel.app/api/calendar/compare-counts | jq
```

## What to Look For

### ✅ Good Result
- `difference: 0`
- `status: "✅ Counts match"`
- Both counts show 160+

### ⚠️ Issue Detected
- `difference > 0` → Counts don't match
- `googleHasMore: true` → Need to run sync
- `dbHasMore: true` → Events may have been deleted
- `discrepancies` array has items → Specific events differ

## How This Helps Fix the 12-Events Bug

1. **Verify Database Count**
   - If DB shows 160+ but app shows 12 → Pagination bug (already fixed)
   - If DB shows 12 → Sync issue (need to investigate)

2. **Verify Google Calendar Count**
   - If Google has 160+ but DB has 12 → Sync not working
   - If both have 160+ → Pagination bug (already fixed)

3. **Identify Missing Events**
   - Shows which events are in Google but not in DB
   - Shows which events are in DB but not in Google

## Deployment Status

- ✅ Code committed: `8fe9950`
- ✅ Pushed to GitHub
- ⏳ Vercel deployment: In progress

**Note**: Wait 2-3 minutes for Vercel to deploy the new endpoint, then test.

## Files Created

1. `api/calendar/compare-counts.ts` - Main endpoint
2. `scripts/test-count-comparison.sh` - Test script
3. `DEPLOYMENT_CHECK.md` - Documentation
4. `COUNT_COMPARISON_API.md` - This file

## Next Steps

1. **Wait for Deployment** (2-3 minutes)
2. **Test the Endpoint**
   ```bash
   curl https://ces-event-app-makersdarik.vercel.app/api/calendar/compare-counts
   ```
3. **Check Results**
   - If difference found, investigate
   - If counts match, verify app shows all events
4. **Fix Any Issues**
   - Run sync if needed
   - Check sync logs
   - Verify calendar ID

