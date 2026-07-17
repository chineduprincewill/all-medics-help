ALTER TABLE appointment_waitlist
  ADD COLUMN IF NOT EXISTS offered_date DATE,
  ADD COLUMN IF NOT EXISTS offered_time TIME,
  ADD COLUMN IF NOT EXISTS offer_notes TEXT;