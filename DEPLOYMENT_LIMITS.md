# Vercel Deployment Limits

## Critical Limit: 12 Serverless Functions

**Vercel Hobby Plan**: Maximum **12 serverless functions** per deployment

**Current Count**: **10 functions** ✅ (under limit)

## Current Functions

1. `api/auth/[action].ts` - Authentication endpoints (verify-code, register, login, refresh, verify)
2. `api/calendar/[action].ts` - Calendar endpoints (events, sync, create, stats, compare-counts, diagnostic)
3. `api/events/[action].ts` - Event endpoints (detect-changes, push, stream)
4. `api/parking/[action].ts` - Parking endpoints (closest, nearby)
5. `api/routes/[action].ts` - Route endpoints (optimize, nearby, save, list, delete)
6. `api/user/[action].ts` - User endpoints (skip-event, restore-event, star-event, unstar-event)
7. `api/version.ts` - Version endpoint
8. `api/report-error.ts` - Error reporting endpoint
9. `api/db-check.ts` - Database health check endpoint
10. `api/reclassify.ts` - Event reclassification endpoint (admin utility)

**Total: 10 functions** ✅ (2 functions remaining before limit)

## How Functions Are Counted

Vercel counts each `.ts` file in the `api/` directory that exports a default handler function:

```typescript
export default async function handler(req: VercelRequest, res: VercelResponse) {
  // ...
}
```

**Files NOT counted as functions:**
- Files in `api/utils/` (utility modules)
- Files in `api/types/` (type definitions)
- Files in `api/config/` (configuration)
- Files in `api/migrations/` (database migrations)
- Files in `api/__tests__/` (test files)
- Files in `api/admin/` (admin utilities)

## Adding New Functionality

### ✅ DO: Consolidate into Existing Functions

**Use `[action].ts` pattern** to handle multiple endpoints in one function:

```typescript
// api/events/[action].ts
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const action = req.query.action as string;
  
  switch (action) {
    case 'detect-changes':
      return await handleDetectChanges(req, res);
    case 'push':
      return await handlePush(req, res);
    case 'stream':
      return await handleStream(req, res);
    default:
      return res.status(404).json({ error: 'Action not found' });
  }
}
```

**URLs work automatically:**
- `/api/events/detect-changes` → `action = 'detect-changes'`
- `/api/events/push` → `action = 'push'`
- `/api/events/stream` → `action = 'stream'`

### ❌ DON'T: Create New Function Files

**Never create new files like:**
- `api/new-feature.ts` ❌
- `api/another-endpoint.ts` ❌

**Instead, add to existing `[action].ts` files:**
- `api/events/[action].ts` ✅ (add new event-related actions here)
- `api/user/[action].ts` ✅ (add new user-related actions here)
- etc.

## Validation

### Before Every Deployment

Run the validation script:

```bash
npm run validate:vercel
```

Or run the full pre-deployment check:

```bash
npm run predeploy
```

### What Gets Validated

1. **Function Count**: Ensures count ≤ 12
2. **Function Detection**: Lists all serverless functions found
3. **Warnings**: Alerts if at limit (12 functions)
4. **Errors**: Blocks deployment if over limit

### Manual Validation

```bash
cd api
npx tsx ../scripts/validate-vercel-limits.ts
```

## Cron Jobs

Cron jobs in `vercel.json` must point to valid endpoints:

```json
{
  "crons": [
    {
      "path": "/api/calendar/sync",
      "schedule": "*/15 * * * *"
    },
    {
      "path": "/api/events/detect-changes",
      "schedule": "*/1 * * * *"
    }
  ]
}
```

**Note**: The `detect-changes` cron path works because Vercel routes `/api/events/detect-changes` to `api/events/[action].ts` with `action = 'detect-changes'`.

## If You Hit the Limit

### Option 1: Consolidate More Functions (Recommended)

- Combine related endpoints into `[action].ts` files
- Remove unused or duplicate functions
- Move admin utilities to a single admin endpoint

### Option 2: Upgrade to Vercel Pro

- **Cost**: ~$20/month per user
- **Benefit**: Unlimited serverless functions
- **When**: If you truly need more than 12 distinct functions

## Monitoring Function Count

Check function count anytime:

```bash
npm run validate:vercel
```

The script will:
- ✅ Show current count if under limit
- ⚠️ Warn if at limit (12 functions)
- ❌ Error if over limit (blocks deployment)

## Git Hooks (Future Enhancement)

Consider adding a pre-commit hook to validate function count:

```bash
# .git/hooks/pre-commit
npm run validate:vercel
```

This prevents commits that would exceed the limit.

## Summary

- **Limit**: 12 functions (Vercel Hobby plan)
- **Current**: 9 functions ✅
- **Rule**: Always consolidate, never create new function files
- **Validation**: Run `npm run validate:vercel` before deploying
- **Documentation**: Update this file if function count changes

---

**Last Updated**: After consolidation of events functions (detect-changes, push, stream) into `api/events/[action].ts`

