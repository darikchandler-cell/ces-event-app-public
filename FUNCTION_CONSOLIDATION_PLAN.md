# Vercel Function Consolidation Plan

## Goal
Reduce from 23+ functions to 7 functions (under Vercel Hobby plan limit of 12)

## Current Status

### ✅ Completed
- **Auth functions** (5 → 1): Combined into `api/auth/[action].ts`
  - verify-code, register, login, refresh, verify

### 🔄 In Progress
- **Routes functions** (5 → 1): Need to combine into `api/routes/[action].ts`
  - optimize, nearby, save, list, delete
- **User functions** (4 → 1): Need to combine into `api/user/[action].ts`
  - skip-event, restore-event, star-event, unstar-event
- **Calendar functions** (6 → 1): Need to combine into `api/calendar/[action].ts`
  - events, sync, create, stats, compare-counts, diagnostic

### 📋 To Do
- Move `api/parking/nearby.ts` → `api/parking.ts`
- Keep `api/version.ts` (1 function)
- Keep `api/report-error.ts` (1 function)

## Final Count
- auth/[action].ts = 1 function
- calendar/[action].ts = 1 function  
- routes/[action].ts = 1 function
- user/[action].ts = 1 function
- parking.ts = 1 function
- version.ts = 1 function
- report-error.ts = 1 function

**Total: 7 functions** ✅ (Well under 12 limit!)

## Implementation Notes

### Vercel Dynamic Routing
Files named `[action].ts` will match URLs like:
- `/api/auth/verify-code` → `req.query.action = 'verify-code'`
- `/api/routes/optimize` → `req.query.action = 'optimize'`

### Action Extraction
```typescript
const action = req.query.action as string;
```

### Routing Pattern
```typescript
switch (action) {
  case 'verify-code':
    return await handleVerifyCode(req, res);
  case 'register':
    return await handleRegister(req, res);
  // ... etc
  default:
    return res.status(404).json({ error: 'Action not found' });
}
```

## Next Steps
1. Complete routes/[action].ts
2. Complete user/[action].ts
3. Complete calendar/[action].ts (most complex - events.ts is large)
4. Move parking/nearby.ts to parking.ts
5. Delete old individual function files
6. Test all endpoints
7. Update vercel.json if needed (cron path should still work)

