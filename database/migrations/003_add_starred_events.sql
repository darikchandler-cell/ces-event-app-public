-- Add user_starred_events table for priority/starred events
-- Run with: neon migrations apply

-- User-specific starred events (priority events)
CREATE TABLE user_starred_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  event_id UUID REFERENCES events(id),
  starred_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, event_id)
);

-- Create indexes on starred events
CREATE INDEX idx_user_starred_events_user_id ON user_starred_events(user_id);
CREATE INDEX idx_user_starred_events_event_id ON user_starred_events(event_id);


