# Starred Events Migration Verification

## Migration File
`003_add_starred_events.sql`

## What It Does
Creates the `user_starred_events` table to track user-specific priority/starred events.

## Verification Steps

### 1. Check if Migration Has Been Applied

Run this SQL query in your database:
```sql
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public' 
  AND table_name = 'user_starred_events'
);
```

If it returns `false`, run the migration:
```bash
neon migrations apply
```

### 2. Verify Table Structure

The table should have:
- `id` (UUID, primary key)
- `user_id` (UUID, foreign key to users)
- `event_id` (UUID, foreign key to events)
- `starred_at` (TIMESTAMP, default NOW())
- UNIQUE constraint on (user_id, event_id)

### 3. Verify Indexes

Check that these indexes exist:
```sql
SELECT indexname 
FROM pg_indexes 
WHERE tablename = 'user_starred_events';
```

Should include:
- `idx_user_starred_events_user_id`
- `idx_user_starred_events_event_id`

### 4. Test API Endpoints

Verify these endpoints work:
- `POST /api/user/star-event` - Star an event
- `POST /api/user/unstar-event` - Unstar an event
- `GET /api/calendar/events` - Should return `starred: boolean` for each event
- `GET /api/routes/nearby` - Should return `starred: boolean` for each event
- `POST /api/routes/optimize` - Should return `starred: boolean` for each event

### 5. Test Mobile App

1. Open an event detail screen
2. Click the star button
3. Verify the star icon changes
4. Refresh events list
5. Verify starred events show the star icon

## Backfill Notes

No backfill is needed for existing events. The `starred` field is:
- User-specific (stored in `user_starred_events` table)
- Calculated on-the-fly when fetching events
- Defaults to `false` if not starred

All API endpoints that return events now include the `starred` field, so existing events will automatically show `starred: false` until a user stars them.

## Troubleshooting

### Table doesn't exist
```bash
# Apply the migration
neon migrations apply

# Or manually run the SQL
psql $DATABASE_URL -f database/migrations/003_add_starred_events.sql
```

### API not returning starred field
- Check that `/api/calendar/events` includes starred events query
- Check that `/api/routes/nearby` includes starred events query
- Check that `/api/routes/optimize` includes starred events query

### Mobile app not showing stars
- Verify API responses include `starred: boolean`
- Check `mobile/hooks/useEvents.ts` maps the starred field
- Check `mobile/types/index.ts` includes `starred?: boolean` in Event interface


