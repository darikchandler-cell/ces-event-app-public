-- Migration: Fix timezone support for events_calendar2 table
-- This migration applies the same timezone fix to events_calendar2 that was applied to events in migration 004
-- Run with: neon migrations apply

-- Convert events_calendar2 table timestamps to timezone-aware
ALTER TABLE events_calendar2 
  ALTER COLUMN start_time TYPE TIMESTAMPTZ USING start_time AT TIME ZONE 'UTC',
  ALTER COLUMN end_time TYPE TIMESTAMPTZ USING end_time AT TIME ZONE 'UTC';

-- Update the index to work with TIMESTAMPTZ
DROP INDEX IF EXISTS idx_events_calendar2_start_time;
CREATE INDEX idx_events_calendar2_start_time ON events_calendar2(start_time);

-- Add comment to document timezone handling
COMMENT ON COLUMN events_calendar2.start_time IS 'Event start time in Pacific timezone (America/Los_Angeles), stored as TIMESTAMPTZ';
COMMENT ON COLUMN events_calendar2.end_time IS 'Event end time in Pacific timezone (America/Los_Angeles), stored as TIMESTAMPTZ';

