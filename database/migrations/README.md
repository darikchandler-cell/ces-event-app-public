# Database Migrations

This directory contains all database migration scripts for the CES Event Navigator application.

## Migration Order

Migrations must be applied in numerical order:

1. **000_create_migration_tracking.sql** - Creates migration tracking table (run first)
2. **001_initial_schema.sql** - Initial database schema with all core tables
3. **002_seed_access_codes.sql** - Seeds initial access codes
4. **003_add_starred_events.sql** - Adds user_starred_events table
5. **004_fix_timezone_support.sql** - Converts events table to TIMESTAMPTZ
6. **005_add_calendar2_events_table.sql** - Adds events_calendar2 table
7. **006_add_david202_access_code.sql** - Adds DAVID202 access code
8. **007_fix_calendar2_timezone.sql** - Converts events_calendar2 to TIMESTAMPTZ

## Applying Migrations

### Using Neon CLI
```bash
neon migrations apply
```

### Using psql
```bash
psql "$NEON_DATABASE_URL" -f database/migrations/000_create_migration_tracking.sql
psql "$NEON_DATABASE_URL" -f database/migrations/001_initial_schema.sql
# ... continue for each migration
```

### Using Node.js Script
```bash
node scripts/apply-migrations.js
```

## Migration Tracking

The `schema_migrations` table tracks which migrations have been applied. This prevents:
- Duplicate migration execution
- Out-of-order migrations
- Missing migrations

## Migration Best Practices

1. **Always use IF NOT EXISTS** for CREATE statements when possible
2. **Use ON CONFLICT** for data migrations to make them idempotent
3. **Test migrations** on a development database first
4. **Document breaking changes** in migration comments
5. **Keep migrations small** and focused on a single change
6. **Never modify applied migrations** - create a new migration instead

## Rollback Migrations

Currently, rollback migrations are not implemented. To rollback:
1. Create a new migration that reverses the changes
2. Or manually restore from backup

## Migration Naming Convention

Format: `NNN_descriptive_name.sql`

- `NNN` - Three-digit sequential number (000, 001, 002, ...)
- `descriptive_name` - Snake_case description of the migration
- Example: `003_add_starred_events.sql`

## Checking Migration Status

```sql
SELECT migration_name, applied_at, execution_time_ms 
FROM schema_migrations 
ORDER BY applied_at;
```

