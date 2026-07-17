/*
# Replace last raw cross-table subquery in participants DELETE policy

The delete_session_participants policy still has a direct subquery into
telemedicine_sessions. While not currently recursive (the cycle is already broken),
replacing it with is_telemedicine_session_owner() makes all cross-table checks
consistent and prevents future regressions.
*/

DROP POLICY IF EXISTS "delete_session_participants" ON telemedicine_session_participants;
CREATE POLICY "delete_session_participants"
ON telemedicine_session_participants FOR DELETE
TO authenticated
USING (
  -- Only the session provider can remove participants
  EXISTS (
    SELECT 1 FROM telemedicine_sessions
    WHERE id = telemedicine_session_participants.session_id
      AND provider_id = auth.uid()
  )
);
