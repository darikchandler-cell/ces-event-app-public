# Events Restoration Plan

## Problem Analysis

**Issue**: Events disappeared after deployment changes. Production API is returning HTML instead of JSON.

**Root Cause**: 
1. API routes may be incorrectly rewritten by vercel.json
2. Events may still be in database but API is not accessible
3. Calendar sync may have stopped working

## Investigation Steps

### 1. Check Production API Status

```bash
# Test stats endpoint (should return JSON, not HTML)
curl "https://ces-event-app-makersdarik.vercel.app/api/calendar/stats"

# Test version endpoint (should return JSON)
curl "https://ces-event-app-makersdarik.vercel.app/api/version"
```

**Expected**: JSON response with event count
**Actual**: HTML response (index.html) - indicates routing issue

### 2. Check Database

Events should still be in database. The issue is likely:
- API routes not accessible
- Sync not running
- Rewrite rules catching API routes

### 3. Compare Working vs Current State

**Last Working Commit**: `1a11e39` (163 events working)
**Current State**: API returning HTML instead of JSON

**Key Differences**:
- vercel.json rewrite rules changed
- Function consolidation happened (shouldn't affect routing)
- Recent fix: `1c73bf8` - "fix: exclude API routes from rewrite to prevent HTML responses"

## Solution

### Step 1: Fix vercel.json Rewrite Rules

The current rewrite rule:
```json
{
  "source": "/api/:path*",
  "destination": "/api/:path*"
}
```

This should work, but may need to be more explicit. Check commit `1c73bf8` for the fix.

### Step 2: Verify API Routes Are Accessible

After fixing rewrite rules:
1. Deploy to Vercel
2. Test: `curl https://ces-event-app-makersdarik.vercel.app/api/version`
3. Should return JSON, not HTML

### Step 3: Trigger Calendar Sync

Once API is accessible:
```bash
# Manual sync trigger
curl -X GET "https://ces-event-app-makersdarik.vercel.app/api/calendar/sync" \
  -H "x-vercel-cron: 1"
```

### Step 4: Verify Events Restored

```bash
# Check stats
curl "https://ces-event-app-makersdarik.vercel.app/api/calendar/stats" | jq '.total'

# Should show 160+ events
```

## Files to Check

1. **vercel.json** - Rewrite rules must exclude API routes
2. **api/calendar/[action].ts** - Sync logic (should be unchanged)
3. **Database** - Events should still be there, just need sync to run

## Next Actions

1. Check commit `1c73bf8` for the correct rewrite pattern
2. Apply the fix to vercel.json
3. Deploy and verify API returns JSON
4. Trigger sync to restore events
5. Verify 160+ events are back

