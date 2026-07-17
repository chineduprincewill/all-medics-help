/*
  # Fix healthcare provider medication insert policy — remove verified requirement

  ## Problem
  The previous INSERT/UPDATE policies on `medications` required
  `verification_status = 'verified'`, but providers may have status 'pending'.
  The clinical_workflows link already establishes the provider-patient relationship,
  so that constraint is the correct trust boundary — verification_status is redundant here.

  ## Changes
  - Drop the old INSERT and UPDATE policies that required verification_status = 'verified'
  - Re-create them requiring only role = 'healthcare' + workflow link
*/

DROP POLICY IF EXISTS "Healthcare providers can insert patient medications" ON medications;
DROP POLICY IF EXISTS "Healthcare providers can update patient medications" ON medications;

CREATE POLICY "Healthcare providers can insert patient medications"
  ON medications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'healthcare'
    )
    AND EXISTS (
      SELECT 1 FROM clinical_workflows
      WHERE clinical_workflows.patient_id = medications.user_id
        AND clinical_workflows.provider_id = auth.uid()
    )
  );

CREATE POLICY "Healthcare providers can update patient medications"
  ON medications
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'healthcare'
    )
    AND EXISTS (
      SELECT 1 FROM clinical_workflows
      WHERE clinical_workflows.patient_id = medications.user_id
        AND clinical_workflows.provider_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'healthcare'
    )
    AND EXISTS (
      SELECT 1 FROM clinical_workflows
      WHERE clinical_workflows.patient_id = medications.user_id
        AND clinical_workflows.provider_id = auth.uid()
    )
  );
