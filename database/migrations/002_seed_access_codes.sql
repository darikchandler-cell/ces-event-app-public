-- Seed initial access codes
-- Run with: neon migrations apply
-- Note: In production, use the config file approach instead

-- Insert sample access codes (replace with your actual codes)
INSERT INTO access_codes (code, created_at) VALUES
  ('ERIC2026', NOW()),
  ('DARIK202', NOW()),
  ('JAMIE202', NOW()),
  ('DAVID202', NOW())
ON CONFLICT (code) DO NOTHING;


