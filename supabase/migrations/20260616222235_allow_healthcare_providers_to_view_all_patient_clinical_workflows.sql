-- Allow any healthcare provider to view all clinical workflows for a patient
-- when browsing their PHR. The existing policy already scopes by patient_id
-- in the application query; this policy just removes the provider_id restriction.

DROP POLICY IF EXISTS "provider_select_clinical_workflows" ON public.clinical_workflows;

CREATE POLICY "provider_select_clinical_workflows"
  ON public.clinical_workflows
  FOR SELECT
  TO authenticated
  USING (public.is_healthcare_provider_user());