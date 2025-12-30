# Bugs Found - Current Codebase Review

## Critical Security Bugs

### 1. **JWT_SECRET Fallback to Hardcoded Value** 🔴 CRITICAL
**Files**: Multiple API endpoints
- `api/auth/login.ts:41`
- `api/auth/register.ts:66,72`
- `api/auth/verify.ts:17`
- `api/routes/optimize.ts:19`
- `api/routes/save.ts:17`
- `api/routes/list.ts:17`
- `api/routes/delete.ts:17`
- `api/routes/nearby.ts:18`
- `api/calendar/events.ts:25`
- `api/user/skip-event.ts:17`
- `api/user/restore-event.ts:17`

**Issue**: All JWT verification uses fallback `'your-secret-key'` if `process.env.JWT_SECRET` is missing. This is a **critical security vulnerability** that allows token forgery in production if the environment variable is not set.

**Impact**: 
- Tokens can be forged if JWT_SECRET is not set
- Production deployments are vulnerable to authentication bypass

**Fix**: 
- Remove all fallback values
- Throw error if JWT_SECRET is not set
- Add environment variable validation on startup

### 2. **Database URL Fallback to Empty String** 🔴 CRITICAL
**File**: `api/utils/db.ts:4`

**Issue**: 
```typescript
const sql = neon(process.env.NEON_DATABASE_URL || '');
```

**Impact**: 
- Database connection will fail silently or throw cryptic errors
- All database operations will fail if env var is missing

**Fix**: 
- Validate that `NEON_DATABASE_URL` is set
- Throw clear error if missing

## Logic Bugs

### 3. **Incorrect Route Order Saving** 🟡 HIGH
**File**: `api/routes/optimize.ts:226`

**Issue**: 
```typescript
[userId, eventIds, optimizedRoute.order.map((_: any, i: number) => i)]
```

This saves `[0, 1, 2, 3...]` (indices) instead of the actual optimized order array.

**Impact**: 
- Saved routes will have incorrect order
- Route optimization results are not persisted correctly

**Fix**: 
```typescript
[userId, eventIds, optimizedRoute.order]
```

### 4. **SQL Query Parameter Mismatch** 🟡 HIGH
**File**: `api/calendar/events.ts:68-71`

**Issue**: 
```typescript
filters.push(`(title ILIKE $${paramCount} OR location ILIKE $${paramCount} OR description ILIKE $${paramCount})`);
const searchTerm = `%${req.query.search}%`;
params.push(searchTerm, searchTerm, searchTerm);
paramCount += 3;
```

The query uses the same parameter placeholder `$${paramCount}` three times, but pushes the search term three times. This creates a mismatch - the query expects one parameter but three are provided.

**Impact**: 
- SQL query will fail with "parameter count mismatch" error
- Search functionality is broken

**Fix**: 
```typescript
filters.push(`(title ILIKE $${paramCount} OR location ILIKE $${paramCount + 1} OR description ILIKE $${paramCount + 2})`);
const searchTerm = `%${req.query.search}%`;
params.push(searchTerm, searchTerm, searchTerm);
paramCount += 3;
```

### 5. **Missing NaN Validation for Coordinates** 🟡 MEDIUM
**File**: `api/routes/nearby.ts:26-28`

**Issue**: 
```typescript
const userLat = parseFloat(lat as string);
const userLng = parseFloat(lng as string);
const radiusMiles = parseFloat(radius as string);
```

No validation that these are valid numbers. If `parseFloat` returns `NaN`, the distance calculation will produce invalid results.

**Impact**: 
- Invalid coordinates cause NaN in distance calculations
- Nearby events feature returns incorrect results

**Fix**: 
```typescript
const userLat = parseFloat(lat as string);
const userLng = parseFloat(lng as string);
const radiusMiles = parseFloat(radius as string);

if (isNaN(userLat) || isNaN(userLng)) {
  return res.status(400).json({ error: 'Invalid latitude or longitude' });
}
if (isNaN(radiusMiles) || radiusMiles <= 0) {
  return res.status(400).json({ error: 'Invalid radius' });
}
```

### 6. **Potential SQL Error with Empty Skipped Events** 🟡 MEDIUM
**File**: `api/routes/nearby.ts:46`

**Issue**: 
```typescript
[skippedEventIds.length > 0 ? skippedEventIds : ['00000000-0000-0000-0000-000000000000']]
```

Using a dummy UUID when `skippedEventIds` is empty. The `!= ALL()` operator might not work correctly with this approach.

**Impact**: 
- Potential SQL errors
- Events might be incorrectly filtered

**Fix**: 
```typescript
const queryParams: any[] = [];
let queryString = `
  SELECT 
    id, title, location, address, lat, lng, start_time, end_time, strip_zone
  FROM events
  WHERE start_time > NOW()
`;

if (skippedEventIds.length > 0) {
  queryString += ` AND id != ALL($1::uuid[])`;
  queryParams.push(skippedEventIds);
}

queryString += ` ORDER BY start_time ASC LIMIT 100`;

const events = await query(queryString, queryParams.length > 0 ? queryParams : undefined);
```

## Error Handling Bugs

### 7. **Unsafe JSON.parse in Calendar Sync** 🟡 MEDIUM
**File**: `api/calendar/sync.ts:22`

**Issue**: 
```typescript
const serviceAccount = JSON.parse(process.env.GOOGLE_CALENDAR_SERVICE_ACCOUNT || '{}');
```

If the environment variable contains invalid JSON, `JSON.parse` will throw an unhandled error.

**Impact**: 
- Calendar sync endpoint crashes if env var is malformed
- No user-friendly error message

**Fix**: 
```typescript
let serviceAccount = {};
try {
  const serviceAccountStr = process.env.GOOGLE_CALENDAR_SERVICE_ACCOUNT;
  if (serviceAccountStr) {
    serviceAccount = JSON.parse(serviceAccountStr);
  }
} catch (error) {
  return res.status(500).json({ error: 'Invalid Google Calendar service account configuration' });
}
```

### 8. **Missing Error Handling for Google Maps API** 🟡 MEDIUM
**File**: `api/routes/optimize.ts:148-152`

**Issue**: 
```typescript
if (response.data.routes && response.data.routes.length > 0) {
  const route = response.data.routes[0];
  travelTime = route.legs[0].duration_in_traffic?.value || route.legs[0].duration.value || travelTime;
  totalDistance += route.legs[0].distance.value || 0;
}
```

No check that `route.legs` exists or has elements before accessing `route.legs[0]`.

**Impact**: 
- Potential runtime error if Google Maps API returns unexpected structure
- Route optimization crashes

**Fix**: 
```typescript
if (response.data.routes && response.data.routes.length > 0) {
  const route = response.data.routes[0];
  if (route.legs && route.legs.length > 0) {
    travelTime = route.legs[0].duration_in_traffic?.value || route.legs[0].duration.value || travelTime;
    totalDistance += route.legs[0].distance.value || 0;
  }
}
```

## Summary

**Total Bugs Found**: 8
- **Critical Security**: 2
- **High Priority Logic**: 2
- **Medium Priority**: 4

**Recommendation**: Fix critical security bugs immediately before deployment. The JWT_SECRET fallback is especially dangerous.


