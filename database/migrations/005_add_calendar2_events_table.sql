-- Add support for second Google Calendar
-- This migration creates a separate table for events from calendar 2
-- Run with: neon migrations apply

-- Cached events from second Google Calendar (calendar 2)
-- Schema matches events table to maintain consistency
CREATE TABLE events_calendar2 (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  google_event_id VARCHAR(255) UNIQUE NOT NULL,
  title VARCHAR(500) NOT NULL,
  location TEXT,
  address TEXT,
  start_time TIMESTAMP NOT NULL,
  end_time TIMESTAMP NOT NULL,
  description TEXT,
  strip_zone VARCHAR(50), -- north, central, south, convention, downtown, airport, off-strip
  lat DECIMAL(10, 8),
  lng DECIMAL(11, 8),
  parking_location_id VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes matching events table for performance
CREATE INDEX idx_events_calendar2_start_time ON events_calendar2(start_time);
CREATE INDEX idx_events_calendar2_strip_zone ON events_calendar2(strip_zone);
CREATE INDEX idx_events_calendar2_google_event_id ON events_calendar2(google_event_id);

-- Add comment documenting the calendar source
COMMENT ON TABLE events_calendar2 IS 'Events synced from second Google Calendar (GOOGLE_CALENDAR_ID_2). Separate from events table for calendar 1.';

