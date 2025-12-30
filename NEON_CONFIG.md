# Neon Database Configuration

## Project Setup

The Neon database project needs to be created manually through the Neon dashboard or CLI. Here's what's configured:

### Configuration Files

1. **`neon.toml`** - Neon CLI configuration file
   - Project name: `ces-event-navigator`
   - Migration directory: `database/migrations`
   - Contains all foreign key rules and references

2. **`database/migrations/001_initial_schema.sql`** - Main schema
   - Creates all tables with foreign key relationships
   - Sets up indexes for performance
   - Defines CASCADE rules for data integrity

3. **`database/migrations/002_seed_access_codes.sql`** - Initial data
   - Seeds access codes from config file

4. **`database/SCHEMA_REFERENCE.md`** - Complete schema documentation
   - All foreign key relationships
   - CASCADE rules explained
   - Index documentation

5. **`database/NEON_SETUP.md`** - Setup instructions
   - Step-by-step guide
   - Connection string setup
   - Migration commands

## Foreign Key Rules (CASCADE)

### ON DELETE CASCADE (Automatic Deletion)
When a **user** is deleted, these are automatically deleted:
- ✅ `user_sessions` (all sessions)
- ✅ `notifications` (all notification history)
- ✅ `user_routes` (all saved routes)
- ✅ `user_skipped_events` (all skipped events)

### No CASCADE (Preserved References)
- `users.access_code_id` → `access_codes.id` (nullable, preserved)
- `notifications.event_id` → `events.id` (nullable, preserved)
- `user_skipped_events.event_id` → `events.id` (preserved)

## Next Steps

1. **Create Neon Project**:
   ```bash
   # Via dashboard: https://console.neon.tech
   # Or via CLI (requires org-id):
   neon projects create --name ces-event-navigator --org-id YOUR_ORG_ID
   ```

2. **Get Connection String**:
   ```bash
   neon connection-string --project-name ces-event-navigator
   ```

3. **Set Environment Variable**:
   ```bash
   echo "NEON_DATABASE_URL=your_connection_string" > api/.env
   ```

4. **Run Migrations**:
   ```bash
   # Using psql
   psql "$NEON_DATABASE_URL" -f database/migrations/001_initial_schema.sql
   psql "$NEON_DATABASE_URL" -f database/migrations/002_seed_access_codes.sql
   ```

## References

- **Schema Reference**: `database/SCHEMA_REFERENCE.md`
- **Setup Guide**: `database/NEON_SETUP.md`
- **Migration Files**: `database/migrations/`


