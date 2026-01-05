-- Migration: Add push notification tokens table
-- This migration creates a table to store Expo push tokens for mobile devices
-- Run with: neon migrations apply

-- User push tokens table for mobile push notifications
CREATE TABLE IF NOT EXISTS user_push_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expo_push_token VARCHAR(255) NOT NULL,
  device_id VARCHAR(255),
  platform VARCHAR(20) NOT NULL, -- 'ios', 'android', 'web'
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_used_at TIMESTAMPTZ DEFAULT NOW(),
  is_active BOOLEAN DEFAULT true
);

-- Create indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_user_push_tokens_user_id ON user_push_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_user_push_tokens_expo_token ON user_push_tokens(expo_push_token);
CREATE INDEX IF NOT EXISTS idx_user_push_tokens_active ON user_push_tokens(is_active, user_id);

-- Unique constraint: one active token per user per device
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_push_tokens_unique_active 
ON user_push_tokens(user_id, device_id, expo_push_token) 
WHERE is_active = true;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_user_push_tokens_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  NEW.last_used_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update timestamp
DROP TRIGGER IF EXISTS trigger_update_user_push_tokens_timestamp ON user_push_tokens;
CREATE TRIGGER trigger_update_user_push_tokens_timestamp
  BEFORE UPDATE ON user_push_tokens
  FOR EACH ROW
  EXECUTE FUNCTION update_user_push_tokens_updated_at();

-- Add comment
COMMENT ON TABLE user_push_tokens IS 'Stores Expo push notification tokens for mobile devices to enable real-time event updates';
COMMENT ON COLUMN user_push_tokens.expo_push_token IS 'Expo push token (ExponentPushToken[xxx])';
COMMENT ON COLUMN user_push_tokens.device_id IS 'Device identifier for deduplication';
COMMENT ON COLUMN user_push_tokens.platform IS 'Platform: ios, android, or web';
COMMENT ON COLUMN user_push_tokens.is_active IS 'Whether this token is currently active';

