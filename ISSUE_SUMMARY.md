# Issue Summary: What Went Wrong After Function Consolidation

## Timeline of Issues

### 1. Initial Problem: CORS Errors
- **Symptom**: Frontend on `localhost:5173` couldn't access API on `localhost:3000`
- **Error**: `Access-Control-Allow-Origin header is missing`
- **Fix Applied**: ✅ Added `http://localhost:5173` to allowed origins in `api/utils/cors.ts`

### 2. Second Problem: API Server Not Running
- **Symptom**: `ERR_CONNECTION_REFUSED` errors
- **Cause**: API server was killed but not restarted
- **Fix Applied**: ✅ Restarted API server

### 3. Third Problem: API Routes Returning HTML Instead of JSON
- **Symptom**: API endpoints return frontend HTML instead of API responses
- **Cause**: `vercel dev` builds and serves frontend from `public/` directory, intercepting API routes
- **Attempted Fix**: Moved `public/` directory, but `vercel.json` buildCommand rebuilds it

### 4. Fourth Problem: Dynamic Route Parameters Not Working
- **Symptom**: API endpoints return 404 "Action not found"
- **Root Cause**: The consolidation plan assumed Vercel dynamic routes work like:
  - URL: `/api/calendar/events`
  - Expected: `req.query.action = 'events'` (automatic)
  - **Reality**: In local dev, `req.query.action` is empty/undefined
- **Fix Applied**: ✅ Updated all `[action].ts` files to extract action from URL path:
  ```typescript
  let action = (req.query.action as string) || '';
  if (!action && req.url) {
    const urlParts = req.url.split('?')[0].split('/').filter(Boolean);
    const calendarIndex = urlParts.indexOf('calendar');
    if (calendarIndex >= 0 && urlParts[calendarIndex + 1]) {
      action = urlParts[calendarIndex + 1];
    }
  }
  ```

### 5. Current Problem: Frontend Still Intercepting API Routes
- **Symptom**: API endpoints still return HTML
- **Cause**: `vercel.json` has `buildCommand` that builds frontend on every `vercel dev` start
- **Status**: ⚠️ Needs solution

## Root Cause Analysis

The consolidation plan document (`FUNCTION_CONSOLIDATION_PLAN.md`) made an incorrect assumption about how Vercel dynamic routes work:

**Assumption (WRONG)**:
```
Files named [action].ts will match URLs like:
- /api/auth/verify-code → req.query.action = 'verify-code'
```

**Reality**:
- In production, Vercel might populate `req.query.action` automatically
- In local dev (`vercel dev`), it does NOT
- We need to manually extract from URL path

## Files Fixed

✅ `api/calendar/[action].ts` - Fixed action extraction
✅ `api/auth/[action].ts` - Fixed action extraction  
✅ `api/routes/[action].ts` - Fixed action extraction
✅ `api/user/[action].ts` - Fixed action extraction
✅ `api/utils/cors.ts` - Added localhost:5173 to allowed origins

## Remaining Issue

The `vercel dev` command is building and serving the frontend, which intercepts API routes. Solutions:

### Option 1: Skip Build in Dev (Recommended)
Modify `vercel.json` to not build frontend in dev mode, or use a flag

### Option 2: Use Separate API Server
Run API separately without frontend build

### Option 3: Configure Routes Priority
Ensure API routes are checked before static files

## Current Workaround

Frontend automatically falls back to production API when localhost fails, so the app still works, just using production backend instead of local.

## Next Steps

1. Fix `vercel dev` to not build/serve frontend (or prioritize API routes)
2. Test all endpoints locally
3. Verify production still works

