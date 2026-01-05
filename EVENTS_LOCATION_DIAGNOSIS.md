# Events Location Diagnosis

## Current Status

**Localhost:**
- ❌ API server is NOT running
- ❌ Cannot check events via API
- ⚠️ Need to start API server to check events

**Production:**
- ⚠️ API routes returning HTML (routing issue)
- ⚠️ Cannot verify events via API

## Where Events Are Located

### 1. Database (Neon PostgreSQL)

Events are stored in the database:
- **Table**: `events` (primary calendar)
- **Table**: `events_calendar2` (secondary calendar, if configured)
- **Location**: Neon PostgreSQL database (cloud)

### 2. How to Check Events

#### Option A: Check Database Directly (No API needed)

```bash
cd api
export $(cat .env.local | grep NEON_DATABASE_URL | xargs)
npx tsx ../scripts/check-events-count.ts
```

This will show:
- Total event count
- Events by zone
- Events by date range
- Next 10 upcoming events
- Last sync time

#### Option B: Start API Server and Check

```bash
# Start API server
./start-api.sh

# In another terminal, check events
curl http://localhost:3000/api/db-check | jq '.events.total'
```

#### Option C: Check Production Database

Production uses the same Neon database. If production API is working:
```bash
curl "https://ces-event-app-makersdarik.vercel.app/api/db-check" | jq '.events.total'
```

## Why Localhost Has No Events

**Possible Reasons:**

1. **API Server Not Running**
   - Solution: Start with `./start-api.sh`
   - Events are in database, but API not accessible to query them

2. **Database Not Connected**
   - Check: `api/.env.local` has `NEON_DATABASE_URL`
   - Solution: Run `cd api && vercel env pull .env.local`

3. **Events Not Synced Yet**
   - Check: Run database check script
   - If count is 0, need to trigger sync
   - Solution: Trigger calendar sync

4. **Sync Failed**
   - Check: Vercel logs or API logs
   - Solution: Fix sync issues and retry

## How to Restore Events

### Step 1: Check Current Event Count

```bash
cd api
export $(cat .env.local | grep NEON_DATABASE_URL | xargs)
npx tsx ../scripts/check-events-count.ts
```

### Step 2: If Count is 0 or Low, Trigger Sync

**Local:**
```bash
# Start API server
./start-api.sh

# In another terminal, trigger sync
curl -X GET "http://localhost:3000/api/calendar/sync" \
  -H "x-vercel-cron: 1"
```

**Production:**
```bash
curl -X GET "https://ces-event-app-makersdarik.vercel.app/api/calendar/sync" \
  -H "x-vercel-cron: 1"
```

### Step 3: Verify Events Restored

```bash
# Check database again
cd api
export $(cat .env.local | grep NEON_DATABASE_URL | xargs)
npx tsx ../scripts/check-events-count.ts
```

Should show 160+ events after sync completes.

## Quick Check Commands

```bash
# Check if API server is running
lsof -ti:3000 && echo "Running" || echo "Not running"

# Check database directly (no API needed)
cd api && export $(cat .env.local | grep NEON_DATABASE_URL | xargs) && npx tsx ../scripts/check-events-count.ts

# Start API server
./start-api.sh

# Check via API (after starting server)
curl http://localhost:3000/api/db-check | jq '.events.total'
```

## Expected Results

**If events exist in database:**
- Total: 160+ events
- Events by zone: Various zones with counts
- Next 10 events: List of upcoming events

**If no events:**
- Total: 0
- Message: "No events found in database"
- Solution: Trigger calendar sync

## Next Steps

1. **Check database directly** to see if events exist
2. **If 0 events**: Trigger calendar sync
3. **If events exist**: Start API server to access them via localhost
4. **Fix production API routing** so production can access events

