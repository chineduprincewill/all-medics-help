
DROP POLICY IF EXISTS "participants_view_sessions" ON telemedicine_sessions;

CREATE POLICY "participants_view_sessions" ON telemedicine_sessions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM telemedicine_session_participants tsp
      WHERE tsp.session_id = telemedicine_sessions.id
        AND tsp.user_id = auth.uid()
    )
  );
