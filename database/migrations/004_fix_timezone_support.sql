-- Migration: Fix timezone support for events
-- Changes TIMESTAMP to TIMESTAMPTZ to properly store timezone-aware timestamps
-- Run with: neon migrations apply

-- Convert events table timestamps to timezone-aware
ALTER TABLE events 
  ALTER COLUMN start_time TYPE TIMESTAMPTZ USING start_time AT TIME ZONE 'UTC',
  ALTER COLUMN end_time TYPE TIMESTAMPTZ USING end_time AT TIME ZONE 'UTC';

-- Note: The USING clause converts existing TIMESTAMP values (which are stored without timezone)
-- to TIMESTAMPTZ by assuming they were in UTC. This is safe because:
-- 1. PostgreSQL TIMESTAMP without timezone is stored as-is (no conversion)
-- 2. We're now explicitly storing with timezone info
-- 3. All new events will be stored with proper timezone context

-- Update the index to work with TIMESTAMPTZ
DROP INDEX IF EXISTS idx_events_start_time;
CREATE INDEX idx_events_start_time ON events(start_time);

-- Add comment to document timezone handling
COMMENT ON COLUMN events.start_time IS 'Event start time in Pacific timezone (America/Los_Angeles), stored as TIMESTAMPTZ';
COMMENT ON COLUMN events.end_time IS 'Event end time in Pacific timezone (America/Los_Angeles), stored as TIMESTAMPTZ';

