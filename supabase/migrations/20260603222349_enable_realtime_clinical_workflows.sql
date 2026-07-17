/*
  # Enable Supabase Realtime for clinical_workflows

  ## Purpose
  Customers subscribe to live updates on their clinical workflows so prescription
  items, lab results and care plan status changes appear instantly without a
  page refresh.

  ## Changes
  - Adds clinical_workflows to the supabase_realtime publication (if not already present)
  - Sets REPLICA IDENTITY FULL so all column values are broadcast in change events,
    which is required for filtered subscriptions (patient_id=eq.X)
*/

DO $$
BEGIN
  -- Add to realtime publication if not already a member
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'clinical_workflows'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE clinical_workflows;
  END IF;
END $$;

-- Full replica identity allows Supabase to broadcast all column values,
-- enabling client-side filtered subscriptions on non-PK columns.
ALTER TABLE clinical_workflows REPLICA IDENTITY FULL;
