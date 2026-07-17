ALTER TABLE telemedicine_sessions
  ADD COLUMN IF NOT EXISTS recording_stopped_at timestamptz;
