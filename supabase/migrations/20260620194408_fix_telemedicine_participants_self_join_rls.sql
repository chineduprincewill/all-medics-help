
-- Allow any authenticated user to insert themselves as a participant in a session
-- they are the provider or patient of (self-join)
DROP POLICY IF EXISTS "insert_session_participants" ON telemedicine_session_participants;

CREATE POLICY "insert_session_participants" ON telemedicine_session_participants
  FOR INSERT TO authenticated
  WITH CHECK (
    -- Provider can add anyone to their session
    EXISTS (
      SELECT 1 FROM telemedicine_sessions ts
      WHERE ts.id = session_id AND ts.provider_id = auth.uid()
    )
    OR
    -- Any participant (provider or patient) can insert their own row
    (
      user_id = auth.uid()
      AND EXISTS (
        SELECT 1 FROM telemedicine_sessions ts
        WHERE ts.id = session_id
          AND (ts.provider_id = auth.uid() OR ts.patient_id = auth.uid())
      )
    )
  );

-- Allow session participants to view all participants in the same session
DROP POLICY IF EXISTS "select_session_participants" ON telemedicine_session_participants;

CREATE POLICY "select_session_participants" ON telemedicine_session_participants
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR added_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM telemedicine_sessions ts
      WHERE ts.id = session_id
        AND (ts.provider_id = auth.uid() OR ts.patient_id = auth.uid())
    )
  );
