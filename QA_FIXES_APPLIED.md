# QA Fixes Applied

## Summary
Fixed critical security and validation issues identified during QA audit.

## Fixes Applied

### 1. ✅ CORS Security Misconfiguration (CRITICAL)
**Fixed**: Updated `api/utils/cors.ts` to not set `Access-Control-Allow-Credentials` when using wildcard origin (per CORS specification).

**Files Updated**:
- `api/utils/cors.ts` - Fixed CORS utility
- `api/routes/save.ts` - Now uses CORS utility
- `api/routes/delete.ts` - Now uses CORS utility
- `api/routes/nearby.ts` - Now uses CORS utility
- `api/routes/optimize.ts` - Now uses CORS utility
- `api/routes/list.ts` - Now uses CORS utility
- `api/auth/login.ts` - Now uses CORS utility
- `api/auth/register.ts` - Now uses CORS utility
- `api/auth/refresh.ts` - Now uses CORS utility
- `api/auth/verify.ts` - Now uses CORS utility
- `api/auth/verify-code.ts` - Now uses CORS utility
- `api/user/skip-event.ts` - Now uses CORS utility

**Change**: Credentials are only set when origin is in allowed list, not with wildcard.

### 2. ✅ Input Validation (MEDIUM)
**Fixed**: Added comprehensive input validation across endpoints.

**Validations Added**:
- **String Length**: 
  - Route names: 1-255 characters
  - Email: 1-255 characters
  - Access codes: 1-50 characters
  - Search terms: max 200 characters
- **Array Size**:
  - Event IDs arrays: max 100 items
- **Type Validation**:
  - All event IDs must be non-empty strings
  - Email format validation (regex)

**Files Updated**:
- `api/routes/save.ts` - Added name and eventIds validation
- `api/routes/optimize.ts` - Added eventIds size and type validation
- `api/auth/register.ts` - Added email and access code length validation
- `api/calendar/events.ts` - Added search term length validation

### 3. ✅ Coordinate Validation (MEDIUM)
**Fixed**: Added coordinate range validation.

**Validations Added**:
- Latitude: -90 to 90
- Longitude: -180 to 180
- Radius: 0 to 100 miles

**Files Updated**:
- `api/routes/nearby.ts` - Added lat/lng range checks and radius validation
- `api/routes/optimize.ts` - Added currentLocation coordinate validation

### 4. ✅ Authorization Check (MEDIUM)
**Fixed**: Added route ownership verification before deletion.

**Change**: `api/routes/delete.ts` now verifies route exists and belongs to user before deletion, returns 404 if not found or access denied.

**Files Updated**:
- `api/routes/delete.ts` - Added ownership verification

## Verification Steps

### Test 1: CORS Configuration
1. Start API: `cd api && vercel dev`
2. Make request with allowed origin: Should include credentials header
3. Make request with disallowed origin: Should use wildcard, no credentials

### Test 2: Input Validation
1. Try to save route with name > 255 chars: Should return 400 error
2. Try to optimize with > 100 event IDs: Should return 400 error
3. Try to register with email > 255 chars: Should return 400 error
4. Try to search with term > 200 chars: Should return 400 error

### Test 3: Coordinate Validation
1. Request nearby with lat=200: Should return 400 error
2. Request nearby with lng=200: Should return 400 error
3. Request nearby with radius=200: Should return 400 error

### Test 4: Authorization
1. Create route as User A
2. Try to delete as User B: Should return 404 error

## Debug Logging
Instrumentation remains in place for verification. Logs are written to `.cursor/debug.log` with `runId: 'post-fix'` to distinguish from initial audit logs.

## Next Steps
1. Run verification tests
2. Review debug logs to confirm fixes
3. Remove instrumentation after successful verification


