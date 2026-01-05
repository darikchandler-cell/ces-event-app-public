# Database Performance Audit Report

## Summary

**Date**: 2024
**Status**: ✅ Indexes are well-configured, minor optimizations recommended

## Current Index Configuration

### Events Table (`events`)

✅ **Indexes Present**:
- `idx_events_start_time` - For date range queries (TIMESTAMPTZ)
- `idx_events_strip_zone` - For zone filtering
- `idx_events_google_event_id` - For calendar sync lookups (UNIQUE constraint)

**Analysis**: Well-indexed for common query patterns.

### Events Calendar 2 Table (`events_calendar2`)

✅ **Indexes Present**:
- `idx_events_calendar2_start_time` - For date range queries
- `idx_events_calendar2_strip_zone` - For zone filtering
- `idx_events_calendar2_google_event_id` - For calendar sync lookups (UNIQUE constraint)

**Analysis**: Matches events table structure, good consistency.

### Notifications Table (`notifications`)

✅ **Indexes Present**:
- `idx_notifications_user_id` - For user-specific queries
- `idx_notifications_sent_at` - For sorting by date

**Recommendation**: Consider composite index `(user_id, sent_at)` for common query pattern:
```sql
SELECT * FROM notifications WHERE user_id = $1 ORDER BY sent_at DESC
```

### Parking Locations Table (`parking_locations`)

✅ **Indexes Present**:
- `idx_parking_locations_coords` - Composite index on (lat, lng) for geospatial queries

**Analysis**: Good for location-based queries. Consider PostGIS extension if complex geospatial queries are needed.

### User Routes Table (`user_routes`)

✅ **Indexes Present**:
- `idx_user_routes_user_id` - For user route queries
- `idx_user_routes_is_active` - For active route filtering

**Recommendation**: Consider composite index `(user_id, is_active)` for common query:
```sql
SELECT * FROM user_routes WHERE user_id = $1 AND is_active = true
```

### User Skipped Events Table (`user_skipped_events`)

✅ **Indexes Present**:
- `idx_user_skipped_events_user_id` - For user-specific queries
- `idx_user_skipped_events_event_id` - For event-based queries
- UNIQUE constraint on `(user_id, event_id)`

**Analysis**: Well-indexed with unique constraint preventing duplicates.

### User Starred Events Table (`user_starred_events`)

✅ **Indexes Present**:
- `idx_user_starred_events_user_id` - For user-specific queries
- `idx_user_starred_events_event_id` - For event-based queries
- UNIQUE constraint on `(user_id, event_id)`

**Analysis**: Well-indexed with unique constraint preventing duplicates.

### Foreign Key Indexes

⚠️ **Missing Indexes**: Foreign keys do not automatically create indexes in PostgreSQL. Review:

- `users.access_code_id` → `access_codes.id` (nullable, may not need index)
- `notifications.event_id` → `events.id` (nullable, may not need index)
- `user_skipped_events.event_id` → `events.id` (already indexed)
- `user_starred_events.event_id` → `events.id` (already indexed)

**Recommendation**: Add index on `notifications.event_id` if queries filter by event_id:
```sql
CREATE INDEX IF NOT EXISTS idx_notifications_event_id ON notifications(event_id);
```

## Query Performance Analysis

### Common Query Patterns

1. **Get events for user with filters**
   - Uses: `idx_events_start_time`, `idx_events_strip_zone`
   - ✅ Well-optimized

2. **Get user's skipped/starred events**
   - Uses: `idx_user_skipped_events_user_id`, `idx_user_starred_events_user_id`
   - ✅ Well-optimized

3. **Get user's routes**
   - Uses: `idx_user_routes_user_id`, `idx_user_routes_is_active`
   - ⚠️ Could benefit from composite index

4. **Get user's notifications**
   - Uses: `idx_notifications_user_id`, `idx_notifications_sent_at`
   - ⚠️ Could benefit from composite index

## Recommended Optimizations

### High Priority

1. **Add composite index for notifications**:
```sql
CREATE INDEX IF NOT EXISTS idx_notifications_user_sent 
ON notifications(user_id, sent_at DESC);
```

2. **Add composite index for user_routes**:
```sql
CREATE INDEX IF NOT EXISTS idx_user_routes_user_active 
ON user_routes(user_id, is_active) WHERE is_active = true;
```

### Medium Priority

3. **Add index for notifications.event_id** (if filtering by event):
```sql
CREATE INDEX IF NOT EXISTS idx_notifications_event_id 
ON notifications(event_id) WHERE event_id IS NOT NULL;
```

4. **Consider partial index for active routes**:
```sql
CREATE INDEX IF NOT EXISTS idx_user_routes_active_only 
ON user_routes(user_id) WHERE is_active = true;
```

### Low Priority

5. **Monitor query performance**:
   - Set up slow query logging
   - Monitor index usage with `pg_stat_user_indexes`
   - Review query plans with `EXPLAIN ANALYZE`

## Performance Monitoring

### Recommended Metrics

1. **Query Performance**:
   - Average query execution time
   - Slow query count (>100ms)
   - Index usage statistics

2. **Connection Metrics**:
   - Active connections
   - Connection pool utilization
   - Connection errors

3. **Database Size**:
   - Table sizes
   - Index sizes
   - Total database size

### Monitoring Queries

```sql
-- Check index usage
SELECT schemaname, tablename, indexname, idx_scan, idx_tup_read, idx_tup_fetch
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC;

-- Check table sizes
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Check slow queries (requires pg_stat_statements extension)
SELECT query, calls, total_time, mean_time
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;
```

## Conclusion

✅ **Overall Assessment**: Database is well-indexed for current query patterns.

**Action Items**:
1. Add composite indexes for common query patterns (notifications, user_routes)
2. Monitor query performance in production
3. Review index usage statistics regularly
4. Consider adding pg_stat_statements extension for query analysis

