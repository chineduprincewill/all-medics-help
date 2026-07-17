-- Denormalize patient and provider names into the request row at insert time.
-- This avoids needing a profiles join on the admin side (which can fail under RLS).
ALTER TABLE record_access_requests
  ADD COLUMN IF NOT EXISTS patient_name text,
  ADD COLUMN IF NOT EXISTS provider_name text;