/*
# Create telemedicine_live_notes table

Real-time note entries captured during telemedicine sessions via speech recognition.
Unlike telemedicine_transcripts (a finalized summary saved manually), this table stores
individual timestamped note lines as they are captured, enabling both participants to see
notes in real time via Postgres Changes subscriptions.

## New Tables
- `telemedicine_live_notes`
  - `id` (uuid, primary key) — client-generated so optimistic updates can deduplicate
  - `session_id` (uuid, FK to telemedicine_sessions) — which session this note belongs to
  - `note_text` (text) — the captured speech or note content
  - `note_timestamp` (text) — display timestamp (HH:MM:SS) generated client-side
  - `created_at` (timestamptz) — server-side creation time for ordering

## Security
- RLS enabled.
- SELECT: any session participant (patient, provider, or extra participant) can read all notes for the session.
- INSERT: same membership check — any participant may insert notes.
- No UPDATE or DELETE — notes are append-only for integrity.

## Realtime
- Added to supabase_realtime publication so Postgres Changes fire for both parties instantly.

## Notes
1. The id is generated client-side (crypto.randomUUID) so the inserter can deduplicate their own Postgres Changes event.
2. Ordering uses created_at ASC for consistent display.
3. This table is NOT a replacement for telemedicine_transcripts — that table stores finalized session summaries. This table stores the raw real-time feed.
*/

CREATE TABLE IF NOT EXISTS telemedicine_live_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES telemedicine_sessions(id) ON DELETE CASCADE,
  note_text text NOT NULL,
  note_timestamp text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS telemedicine_live_notes_session_id_idx
  ON telemedicine_live_notes(session_id);

ALTER TABLE telemedicine_live_notes ENABLE ROW LEVEL SECURITY;

-- Any session participant can read notes
DROP POLICY IF EXISTS "session_members_select_live_notes" ON telemedicine_live_notes;
CREATE POLICY "session_members_select_live_notes" ON telemedicine_live_notes
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions s
      WHERE s.id = session_id
        AND (s.patient_id = auth.uid() OR s.provider_id = auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM telemedicine_session_participants p
      WHERE p.session_id = telemedicine_live_notes.session_id
        AND p.user_id = auth.uid()
    )
  );

-- Any session participant can insert notes
DROP POLICY IF EXISTS "session_members_insert_live_notes" ON telemedicine_live_notes;
CREATE POLICY "session_members_insert_live_notes" ON telemedicine_live_notes
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions s
      WHERE s.id = session_id
        AND (s.patient_id = auth.uid() OR s.provider_id = auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM telemedicine_session_participants p
      WHERE p.session_id = telemedicine_live_notes.session_id
        AND p.user_id = auth.uid()
    )
  );

-- Enable realtime so Postgres Changes fire for all subscribers
ALTER PUBLICATION supabase_realtime ADD TABLE telemedicine_live_notes;
