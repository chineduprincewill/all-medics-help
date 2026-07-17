/*
  # Relax clinical_workflows INSERT policy

  ## Problem
  The existing INSERT policy required `is_verified_healthcare_provider()` which
  checks `verification_status = 'verified'`. Healthcare providers with a
  'pending' verification status were blocked from creating patient visits.

  ## Change
  Replace the INSERT policy so it only requires the user to have role = 'healthcare'
  and be the provider_id on the row. Verification status is not relevant to
  internal clinical record-keeping.
*/

DROP POLICY IF EXISTS "Healthcare providers can create workflows" ON clinical_workflows;

CREATE POLICY "Healthcare providers can create workflows"
  ON clinical_workflows
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = provider_id
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role = 'healthcare'
    )
  );
