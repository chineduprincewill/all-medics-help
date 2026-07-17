
-- Add speaker_id column for attribution
ALTER TABLE telemedicine_live_notes
  ADD COLUMN IF NOT EXISTS speaker_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

-- REPLICA IDENTITY FULL ensures the full row is in WAL events, which is required
-- for Supabase Realtime to evaluate row-level filters reliably
ALTER TABLE telemedicine_live_notes REPLICA IDENTITY FULL;

-- Drop the complex subquery-based policies — Supabase Realtime evaluates RLS for
-- each subscriber synchronously; nested EXISTS subqueries can silently fail or time
-- out, causing events to be dropped.  Replace with a simple security-definer helper
-- function that does a single indexed lookup and is safe to call from RLS.

DROP POLICY IF EXISTS "session_members_select_live_notes" ON telemedicine_live_notes;
DROP POLICY IF EXISTS "session_members_insert_live_notes" ON telemedicine_live_notes;
DROP POLICY IF EXISTS "session_members_update_live_notes" ON telemedicine_live_notes;
DROP POLICY IF EXISTS "session_members_delete_live_notes" ON telemedicine_live_notes;

-- Helper: returns true when the calling user is a patient/provider of the session
-- or an active extra participant.  SECURITY DEFINER + search_path lock prevents
-- privilege escalation.
CREATE OR REPLACE FUNCTION is_live_note_session_member(p_session_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM telemedicine_sessions
    WHERE id = p_session_id
      AND (patient_id = auth.uid() OR provider_id = auth.uid())
  )
  OR EXISTS (
    SELECT 1 FROM telemedicine_session_participants
    WHERE session_id = p_session_id
      AND user_id = auth.uid()
      AND status != 'left'
  );
$$;

CREATE POLICY "live_notes_select" ON telemedicine_live_notes
  FOR SELECT TO authenticated
  USING (is_live_note_session_member(session_id));

CREATE POLICY "live_notes_insert" ON telemedicine_live_notes
  FOR INSERT TO authenticated
  WITH CHECK (
    speaker_id = auth.uid()
    AND is_live_note_session_member(session_id)
  );

CREATE POLICY "live_notes_update" ON telemedicine_live_notes
  FOR UPDATE TO authenticated
  USING (speaker_id = auth.uid())
  WITH CHECK (speaker_id = auth.uid());

CREATE POLICY "live_notes_delete" ON telemedicine_live_notes
  FOR DELETE TO authenticated
  USING (speaker_id = auth.uid());
