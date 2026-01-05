-- Add DAVID202 access code
-- Run with: neon migrations apply --file database/migrations/003_add_david202.sql
-- Or: psql "$NEON_DATABASE_URL" -f database/migrations/003_add_david202.sql

INSERT INTO access_codes (code, created_at) 
VALUES ('DAVID202', NOW())
ON CONFLICT (code) DO NOTHING;

