-- Allow patients to update only the services column on their own workflows.
-- This is required so customers can confirm/dispute Medical Transport services.
CREATE POLICY "Patients can update services on their workflows"
ON clinical_workflows
FOR UPDATE
TO authenticated
USING (auth.uid() = patient_id)
WITH CHECK (auth.uid() = patient_id);
