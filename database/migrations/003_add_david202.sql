-- Add DAVID202 access code
-- Migration: 006_add_david202_access_code
-- Run with: neon migrations apply --file database/migrations/006_add_david202_access_code.sql
-- Or: psql "$NEON_DATABASE_URL" -f database/migrations/006_add_david202_access_code.sql

INSERT INTO access_codes (code, created_at) 
VALUES ('DAVID202', NOW())
ON CONFLICT (code) DO NOTHING;

