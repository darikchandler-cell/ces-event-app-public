# Routing Issue Diagnosis

## Problem Summary

After consolidating Vercel functions, the API endpoints are returning 404 errors in local development.

## Root Cause

The consolidation plan assumed that Vercel dynamic routes work like this:
- File: `api/calendar/[action].ts`
- URL: `/api/calendar/events`
- Expected: `req.query.action = 'events'`

**However**, in Vercel's local dev environment (`vercel dev`), dynamic route parameters from the URL path are NOT automatically populated in `req.query`. 

## What Actually Happens

1. **Frontend calls**: `/api/calendar/events` (no query parameter)
2. **Handler expects**: `req.query.action` to contain `'events'`
3. **Reality**: `req.query.action` is `undefined` or empty string
4. **Result**: Handler returns 404 "Action not found"

## The Fix

We need to extract the action from the URL path manually. In Vercel, we can use `req.url` to parse the path segment.

## Solution Options

### Option 1: Extract from URL Path (Recommended)
Parse the action from `req.url`:
```typescript
const urlParts = req.url?.split('/') || [];
const action = urlParts[urlParts.length - 1] || '';
```

### Option 2: Use Query Parameter
Change frontend to call: `/api/calendar/events?action=events`

### Option 3: Use Different File Structure
Create separate files for each action (but this defeats consolidation)

## Current Status

- ✅ CORS fix applied (localhost:5173 added)
- ❌ Dynamic route parameter extraction broken
- ✅ Production API works (frontend falls back to it)
- ❌ Local dev API returns 404

## Next Steps

1. Fix dynamic route parameter extraction in all `[action].ts` files
2. Test locally
3. Verify production still works

