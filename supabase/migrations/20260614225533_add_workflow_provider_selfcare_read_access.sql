-- Allow healthcare providers who have an existing clinical workflow with a patient
-- to view that patient's selfcare data, regardless of verification_status.
-- This is a fallback for providers who haven't been fully verified yet.

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['vital_signs', 'medications', 'symptoms', 'immunizations', 'allergies']
  LOOP
    EXECUTE format(
      'CREATE POLICY "provider_workflow_select_%I"
       ON %I FOR SELECT TO authenticated
       USING (
         EXISTS (
           SELECT 1 FROM clinical_workflows cw
           WHERE cw.patient_id = %I.user_id
             AND cw.provider_id = auth.uid()
         )
       )',
      tbl, tbl, tbl
    );
  END LOOP;
END $$;
