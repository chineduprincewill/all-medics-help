DROP POLICY IF EXISTS "select_session_participants" ON telemedicine_session_participants;

CREATE POLICY "select_session_participants" ON telemedicine_session_participants FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR added_by = auth.uid());
