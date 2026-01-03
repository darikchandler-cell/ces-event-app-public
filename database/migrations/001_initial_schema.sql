-- Initial database schema for CES Event Navigator
-- Run with: neon migrations apply

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Access codes table
CREATE TABLE access_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(20) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  revoked_at TIMESTAMP,
  usage_count INTEGER DEFAULT 0,
  last_used_at TIMESTAMP
);

-- User accounts (email-based)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  access_code_id UUID REFERENCES access_codes(id),
  created_at TIMESTAMP DEFAULT NOW(),
  last_login TIMESTAMP,
  notification_preference_minutes INTEGER DEFAULT 30,
  proximity_radius_miles INTEGER DEFAULT 5
);

-- User sessions (linked to user accounts)
CREATE TABLE user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  device_id VARCHAR(255),
  access_token VARCHAR(500),
  refresh_token VARCHAR(500),
  created_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP,
  last_active TIMESTAMP DEFAULT NOW()
);

-- Cached events (synced from Google Calendar)
CREATE TABLE events (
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

-- Create index on events for faster queries
CREATE INDEX idx_events_start_time ON events(start_time);
CREATE INDEX idx_events_strip_zone ON events(strip_zone);
CREATE INDEX idx_events_google_event_id ON events(google_event_id);

-- Notification history (user-specific)
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  event_id UUID REFERENCES events(id),
  sent_at TIMESTAMP DEFAULT NOW(),
  notification_type VARCHAR(50), -- pre_event, route_update, etc.
  read_at TIMESTAMP
);

-- Create index on notifications
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_sent_at ON notifications(sent_at);

-- Parking locations cache
CREATE TABLE parking_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255),
  lat DECIMAL(10, 8) NOT NULL,
  lng DECIMAL(11, 8) NOT NULL,
  is_free BOOLEAN DEFAULT true,
  verified_at TIMESTAMP,
  source VARCHAR(50) -- api, user_report, manual
);

-- Create index on parking locations for geospatial queries
CREATE INDEX idx_parking_locations_coords ON parking_locations(lat, lng);

-- User route preferences (skipped events, active routes) - USER-SPECIFIC
CREATE TABLE user_routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  event_ids UUID[] NOT NULL, -- Array of event IDs in route
  skipped_event_ids UUID[], -- Events THIS USER skipped/removed
  optimized_order INTEGER[], -- Order of events in route
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create index on user routes
CREATE INDEX idx_user_routes_user_id ON user_routes(user_id);
CREATE INDEX idx_user_routes_is_active ON user_routes(is_active);

-- User-specific skipped events (persistent across sessions)
CREATE TABLE user_skipped_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  event_id UUID REFERENCES events(id),
  skipped_at TIMESTAMP DEFAULT NOW(),
  reason VARCHAR(100), -- conflict, too_far, user_choice, etc.
  UNIQUE(user_id, event_id)
);

-- Create index on skipped events
CREATE INDEX idx_user_skipped_events_user_id ON user_skipped_events(user_id);
CREATE INDEX idx_user_skipped_events_event_id ON user_skipped_events(event_id);


