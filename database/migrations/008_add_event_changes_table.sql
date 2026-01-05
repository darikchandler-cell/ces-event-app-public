-- Migration: Add event changes tracking table
-- This migration creates a table to track event changes for real-time updates
-- Run with: neon migrations apply

-- Event changes table to track insert/update/delete operations
CREATE TABLE IF NOT EXISTS event_changes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL,
  table_name VARCHAR(50) NOT NULL, -- 'events' or 'events_calendar2'
  change_type VARCHAR(20) NOT NULL, -- 'insert', 'update', 'delete'
  changed_at TIMESTAMPTZ DEFAULT NOW(),
  processed BOOLEAN DEFAULT false,
  metadata JSONB -- Store additional change information if needed
);

-- Create indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_event_changes_processed ON event_changes(processed, changed_at);
CREATE INDEX IF NOT EXISTS idx_event_changes_event_id ON event_changes(event_id);
CREATE INDEX IF NOT EXISTS idx_event_changes_changed_at ON event_changes(changed_at);

-- Function to log event changes
CREATE OR REPLACE FUNCTION log_event_change()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO event_changes (event_id, table_name, change_type, metadata)
    VALUES (NEW.id, TG_TABLE_NAME, 'insert', jsonb_build_object('title', NEW.title));
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO event_changes (event_id, table_name, change_type, metadata)
    VALUES (NEW.id, TG_TABLE_NAME, 'update', jsonb_build_object('title', NEW.title));
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO event_changes (event_id, table_name, change_type, metadata)
    VALUES (OLD.id, TG_TABLE_NAME, 'delete', jsonb_build_object('title', OLD.title));
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create triggers on events table
DROP TRIGGER IF EXISTS trigger_log_event_changes ON events;
CREATE TRIGGER trigger_log_event_changes
  AFTER INSERT OR UPDATE OR DELETE ON events
  FOR EACH ROW
  EXECUTE FUNCTION log_event_change();

-- Create triggers on events_calendar2 table
DROP TRIGGER IF EXISTS trigger_log_event_changes_calendar2 ON events_calendar2;
CREATE TRIGGER trigger_log_event_changes_calendar2
  AFTER INSERT OR UPDATE OR DELETE ON events_calendar2
  FOR EACH ROW
  EXECUTE FUNCTION log_event_change();

-- Add comment
COMMENT ON TABLE event_changes IS 'Tracks event changes for real-time updates via SSE and push notifications';
COMMENT ON COLUMN event_changes.table_name IS 'Source table: events or events_calendar2';
COMMENT ON COLUMN event_changes.change_type IS 'Type of change: insert, update, or delete';
COMMENT ON COLUMN event_changes.processed IS 'Whether this change has been broadcast to clients';

