# Database Schema Reference & Foreign Key Rules

This document describes all foreign key relationships, constraints, and referential integrity rules in the CES Event Navigator database.

## Table Relationships

### 1. Access Codes → Users
**Relationship**: `users.access_code_id` → `access_codes.id`
- **Type**: Optional Foreign Key (nullable)
- **Cascade**: None (no ON DELETE CASCADE)
- **Purpose**: Links users to the access code they used for registration
- **Rule**: When an access code is deleted, users remain but lose the reference

### 2. Users → User Sessions
**Relationship**: `user_sessions.user_id` → `users.id`
- **Type**: Required Foreign Key
- **Cascade**: `ON DELETE CASCADE`
- **Purpose**: Links sessions to user accounts
- **Rule**: When a user is deleted, all their sessions are automatically deleted

### 3. Users → Notifications
**Relationship**: `notifications.user_id` → `users.id`
- **Type**: Required Foreign Key
- **Cascade**: `ON DELETE CASCADE`
- **Purpose**: Links notifications to user accounts
- **Rule**: When a user is deleted, all their notification history is deleted

### 4. Events → Notifications
**Relationship**: `notifications.event_id` → `events.id`
- **Type**: Optional Foreign Key (nullable)
- **Cascade**: None
- **Purpose**: Links notifications to events
- **Rule**: When an event is deleted, notifications remain but lose the event reference

### 5. Users → User Routes
**Relationship**: `user_routes.user_id` → `users.id`
- **Type**: Required Foreign Key
- **Cascade**: `ON DELETE CASCADE`
- **Purpose**: Links saved routes to user accounts
- **Rule**: When a user is deleted, all their saved routes are deleted

### 6. Users → User Skipped Events
**Relationship**: `user_skipped_events.user_id` → `users.id`
- **Type**: Required Foreign Key
- **Cascade**: `ON DELETE CASCADE`
- **Purpose**: Links skipped events to user accounts
- **Rule**: When a user is deleted, all their skipped events are deleted

### 7. Events → User Skipped Events
**Relationship**: `user_skipped_events.event_id` → `events.id`
- **Type**: Required Foreign Key
- **Cascade**: None
- **Purpose**: Links skipped events to the event being skipped
- **Rule**: When an event is deleted, skipped event records remain (orphaned)

## Unique Constraints

1. **access_codes.code**: Each access code must be unique
2. **users.email**: Each email address can only have one account
3. **events.google_event_id**: Each Google Calendar event ID can only exist once
4. **user_skipped_events(user_id, event_id)**: A user can only skip an event once (composite unique)

## Indexes for Performance

### Events Table
- `idx_events_start_time`: Fast date range queries
- `idx_events_strip_zone`: Fast zone filtering
- `idx_events_google_event_id`: Fast lookups during calendar sync

### Notifications Table
- `idx_notifications_user_id`: Fast user-specific queries
- `idx_notifications_sent_at`: Fast sorting by date

### Parking Locations Table
- `idx_parking_locations_coords`: Fast geospatial queries (lat, lng)

### User Routes Table
- `idx_user_routes_user_id`: Fast user route queries
- `idx_user_routes_is_active`: Fast filtering of active routes

### User Skipped Events Table
- `idx_user_skipped_events_user_id`: Fast user-specific skipped events
- `idx_user_skipped_events_event_id`: Fast event-based queries

## Data Integrity Rules

### User Deletion Cascade Chain
When a user is deleted, the following are automatically deleted:
1. All user sessions (`user_sessions`)
2. All notifications (`notifications`)
3. All user routes (`user_routes`)
4. All user skipped events (`user_skipped_events`)

### Event Deletion
- Events can be deleted independently
- Notifications referencing deleted events will have `event_id = NULL`
- User skipped events referencing deleted events will remain (orphaned records)

### Access Code Deletion
- Access codes can be deleted independently
- Users referencing deleted access codes will have `access_code_id = NULL`
- This allows tracking which code was used without blocking deletion

## Array Fields

### user_routes.event_ids (UUID[])
- Stores array of event UUIDs in the route
- Used for quick route retrieval without joins
- No foreign key constraint (for performance)

### user_routes.skipped_event_ids (UUID[])
- Stores array of event UUIDs skipped in this route
- User-specific filtering
- No foreign key constraint (for performance)

### user_routes.optimized_order (INTEGER[])
- Stores the optimized order of events
- Maps to indices in `event_ids` array
- Example: `[0, 2, 1]` means event_ids[0], then event_ids[2], then event_ids[1]

## Data Types Reference

- **UUID**: All primary keys and foreign keys
- **TIMESTAMP**: All date/time fields (stored in UTC, converted to local time in app)
- **DECIMAL(10,8)**: Latitude coordinates (precision: 8 decimal places)
- **DECIMAL(11,8)**: Longitude coordinates (precision: 8 decimal places)
- **UUID[]**: Arrays of UUIDs for route event lists
- **INTEGER[]**: Arrays of integers for route ordering
- **VARCHAR**: Variable length strings with specified max lengths
- **TEXT**: Unlimited length text fields
- **BOOLEAN**: True/false values

## Migration Order

1. **001_initial_schema.sql**: Creates all tables, indexes, and foreign keys
2. **002_seed_access_codes.sql**: Seeds initial access codes (optional)

## Query Performance Notes

- All foreign key relationships are indexed for fast joins
- User-specific queries use indexes on `user_id` columns
- Date range queries use indexes on timestamp columns
- Geospatial queries use composite indexes on (lat, lng)


