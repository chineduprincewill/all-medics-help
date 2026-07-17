-- Add session-wide recording state columns to telemedicine_sessions
ALTER TABLE telemedicine_sessions
  ADD COLUMN IF NOT EXISTS recording_active      boolean   NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS recording_started_by  uuid      REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS recording_started_at  timestamptz;

-- Allow participants to update the recording columns (provider or patient)
CREATE POLICY "session_participant_update_recording" ON telemedicine_sessions
  FOR UPDATE TO authenticated
  USING  (auth.uid() = provider_id OR auth.uid() = patient_id)
  WITH CHECK (auth.uid() = provider_id OR auth.uid() = patient_id);
