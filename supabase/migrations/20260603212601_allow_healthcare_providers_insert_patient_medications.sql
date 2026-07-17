/*
  # Allow healthcare providers to insert and update patient medications

  ## Problem
  The `medications` table only has an ALL policy for `user_id = auth.uid()`,
  which means a healthcare provider cannot insert medications on behalf of a patient
  (since provider's auth.uid() != patient's user_id).

  ## Changes
  1. New INSERT policy: verified healthcare providers can insert medications
     for patients they have an active clinical workflow with.
  2. New UPDATE policy: same providers can update those medications (e.g., deactivate).

  ## Security
  - Provider must be authenticated, role='healthcare', verification_status='verified'
  - The patient (user_id) must be linked to the provider via clinical_workflows
*/

CREATE POLICY "Healthcare providers can insert patient medications"
  ON medications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'healthcare'
        AND profiles.verification_status = 'verified'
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
        AND profiles.verification_status = 'verified'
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
        AND profiles.verification_status = 'verified'
    )
    AND EXISTS (
      SELECT 1 FROM clinical_workflows
      WHERE clinical_workflows.patient_id = medications.user_id
        AND clinical_workflows.provider_id = auth.uid()
    )
  );
