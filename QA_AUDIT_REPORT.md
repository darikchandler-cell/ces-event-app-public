# QA Audit Report - CES Event App

## Audit Date
Generated during comprehensive QA audit session

## Critical Issues Found

### 1. 🔴 CRITICAL: CORS Security Misconfiguration
**Severity**: HIGH  
**Location**: Multiple endpoints (routes/save.ts, routes/delete.ts, auth/refresh.ts, etc.)

**Issue**: 
- Using `Access-Control-Allow-Credentials: true` with `Access-Control-Allow-Origin: '*'` 
- This is **invalid per CORS specification** and a security vulnerability
- Browsers will reject these headers, potentially breaking legitimate requests
- Some endpoints use `origin = req.headers.origin || '*'` which allows any origin

**Affected Files**:
- `api/routes/save.ts` (line 9-10)
- `api/routes/delete.ts` (line 8-9)
- `api/auth/refresh.ts` (line 9-10)
- `api/auth/login.ts` (line 9-10)
- `api/auth/register.ts` (line 9-10)
- `api/routes/list.ts` (line 8-9)
- `api/routes/nearby.ts` (line 8-9)
- `api/routes/optimize.ts` (line 9-10)
- `api/user/skip-event.ts` (line 8-9)
- And more...

**Fix Required**: 
- Use `setCorsHeaders()` from `api/utils/cors.ts` consistently (already implemented in some files)
- OR remove `Access-Control-Allow-Credentials: true` if using wildcard origin
- OR use specific allowed origins list

### 2. 🟡 MEDIUM: Missing Input Validation
**Severity**: MEDIUM  
**Location**: Multiple endpoints

**Issues**:

#### a) Missing String Length Validation
- `routes/save.ts`: `name` field has no max length check (could cause DB errors)
- `auth/register.ts`: `email` has no max length check (DB column likely has limit)
- `calendar/events.ts`: `search` query parameter has no length limit

#### b) Missing Array Size Validation
- `routes/optimize.ts`: `eventIds` array has no max size limit (could cause performance issues)
- `routes/save.ts`: `eventIds` array has no max size limit

#### c) Missing Coordinate Range Validation
- `routes/nearby.ts`: Validates NaN but not range (-90 to 90 for lat, -180 to 180 for lng)
- `routes/optimize.ts`: `currentLocation` coordinates not validated for range

### 3. 🟡 MEDIUM: Missing Authorization Verification
**Severity**: MEDIUM  
**Location**: `api/routes/delete.ts`

**Issue**: 
- While the query includes `user_id = $2`, there's no verification that the route exists and belongs to the user before deletion
- If route doesn't exist, query silently succeeds (no error, but also no deletion)
- Should check route ownership first, then delete

### 4. 🟢 LOW: Error Information Leakage
**Severity**: LOW  
**Location**: Multiple endpoints

**Issues**:
- Some error messages might expose internal details
- Database errors could leak schema information
- Stack traces in development might be exposed in production

### 5. 🟢 LOW: Missing Rate Limiting
**Severity**: LOW  
**Location**: All endpoints

**Issue**: 
- No rate limiting implemented
- Vulnerable to abuse (brute force, DoS)
- Should implement per-IP or per-user rate limiting

## Test Scenarios

### Test 1: CORS Configuration
**Purpose**: Verify CORS headers are correctly configured

**Steps**:
1. Start API server: `cd api && vercel dev`
2. Make a request with Origin header: `curl -H "Origin: http://evil.com" http://localhost:3000/api/routes/list`
3. Check response headers for CORS configuration

**Expected**: Should not allow credentials with wildcard origin

### Test 2: Input Validation - String Length
**Purpose**: Test if long strings cause issues

**Steps**:
1. Try to save a route with a very long name (1000+ characters)
2. Try to register with a very long email (500+ characters)
3. Try to search with a very long search term (1000+ characters)

**Expected**: Should reject with 400 error and appropriate message

### Test 3: Input Validation - Array Size
**Purpose**: Test if large arrays cause performance issues

**Steps**:
1. Try to optimize route with 1000+ event IDs
2. Try to save route with 1000+ event IDs

**Expected**: Should reject with 400 error or have reasonable limit

### Test 4: Coordinate Validation
**Purpose**: Test if invalid coordinates are handled

**Steps**:
1. Request nearby events with lat=200, lng=200 (out of range)
2. Request nearby events with lat=-200, lng=-200 (out of range)
3. Request optimize with invalid currentLocation coordinates

**Expected**: Should reject with 400 error

### Test 5: Authorization Check
**Purpose**: Verify users can only access their own resources

**Steps**:
1. Create a route as User A
2. Try to delete that route as User B (different token)
3. Check if deletion succeeds or fails

**Expected**: Should fail with 403 or 404 error

## Instrumentation Added

Debug logging has been added to track:
- CORS configuration (hypothesis A)
- Input validation (hypothesis B)
- Authorization checks (hypothesis D)
- Coordinate validation (hypothesis E)

Logs are written to: `.cursor/debug.log`

## Next Steps

1. Run the API server and execute test scenarios
2. Review debug logs to confirm issues
3. Fix identified issues based on evidence
4. Re-test to verify fixes


