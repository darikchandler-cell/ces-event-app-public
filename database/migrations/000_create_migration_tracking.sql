-- Migration tracking table
-- This table tracks which migrations have been applied to the database
-- Run this FIRST before any other migrations

CREATE TABLE IF NOT EXISTS schema_migrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  migration_name VARCHAR(255) UNIQUE NOT NULL,
  applied_at TIMESTAMP DEFAULT NOW(),
  checksum VARCHAR(64), -- SHA256 hash of migration file for verification
  execution_time_ms INTEGER, -- Time taken to apply migration
  applied_by VARCHAR(255) -- User/system that applied the migration
);

-- Create index for fast lookups
CREATE INDEX IF NOT EXISTS idx_schema_migrations_name ON schema_migrations(migration_name);
CREATE INDEX IF NOT EXISTS idx_schema_migrations_applied_at ON schema_migrations(applied_at);

-- Add comment
COMMENT ON TABLE schema_migrations IS 'Tracks applied database migrations to prevent duplicate execution';

