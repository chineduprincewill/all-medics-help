
-- Allow verified healthcare providers to read patient selfcare data
-- This mirrors what the selfcare system description said about provider access

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['vital_signs','medications','symptoms','immunizations','allergies','care_plans','lab_results','health_goals','health_notes']
  LOOP
    -- Drop existing provider select policy if any (idempotent)
    EXECUTE format('DROP POLICY IF EXISTS "provider_select_%s" ON %I', tbl, tbl);

    -- Create provider select policy
    EXECUTE format(
      'CREATE POLICY "provider_select_%s" ON %I
       FOR SELECT TO authenticated
       USING (
         EXISTS (
           SELECT 1 FROM profiles p
           WHERE p.id = auth.uid()
             AND p.role = ''healthcare''
             AND p.verification_status = ''verified''
         )
       )',
      tbl, tbl
    );
  END LOOP;
END $$;
