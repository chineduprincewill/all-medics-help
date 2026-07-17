-- Multi-provider telemedicine session participants
CREATE TABLE telemedicine_session_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES telemedicine_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id),
  full_name TEXT,
  added_by UUID REFERENCES profiles(id),
  role TEXT NOT NULL DEFAULT 'provider' CHECK (role IN ('provider', 'observer')),
  status TEXT NOT NULL DEFAULT 'invited' CHECK (status IN ('invited', 'active', 'left')),
  joined_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(session_id, user_id)
);

ALTER TABLE telemedicine_session_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_session_participants"
  ON telemedicine_session_participants FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM telemedicine_sessions ts
      WHERE ts.id = session_id
      AND (ts.patient_id = auth.uid() OR ts.provider_id = auth.uid())
    )
  );

CREATE POLICY "insert_session_participants"
  ON telemedicine_session_participants FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions ts
      WHERE ts.id = session_id
      AND ts.provider_id = auth.uid()
    )
  );

CREATE POLICY "update_own_participation"
  ON telemedicine_session_participants FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "delete_session_participants"
  ON telemedicine_session_participants FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions ts
      WHERE ts.id = session_id
      AND ts.provider_id = auth.uid()
    )
  );

-- Allow additional participants to read sessions they've been invited to
DROP POLICY IF EXISTS "participants_view_sessions" ON telemedicine_sessions;
CREATE POLICY "participants_view_sessions"
  ON telemedicine_sessions FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM telemedicine_session_participants tsp
      WHERE tsp.session_id = id AND tsp.user_id = auth.uid()
    )
  );

-- Realtime
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE telemedicine_session_participants;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE telemedicine_sessions;
EXCEPTION WHEN OTHERS THEN NULL; END $$;
