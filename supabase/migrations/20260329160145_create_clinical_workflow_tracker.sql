/*
  # Create Clinical Workflow Tracker System

  1. New Tables
    - `clinical_workflows` - Track patient care workflows for healthcare providers

  2. Security
    - Enable RLS
    - Healthcare providers can manage their own workflows
    - Patients can view their own workflows
*/

CREATE TABLE IF NOT EXISTS clinical_workflows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  visit_type text NOT NULL CHECK (visit_type IN ('consultation', 'follow_up', 'emergency', 'routine_checkup', 'procedure')),
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'completed', 'cancelled')),
  priority text DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  chief_complaint text,
  vital_signs jsonb DEFAULT '{}'::jsonb,
  symptoms jsonb DEFAULT '[]'::jsonb,
  diagnosis text,
  treatment_plan text,
  medications_prescribed jsonb DEFAULT '[]'::jsonb,
  lab_tests_ordered jsonb DEFAULT '[]'::jsonb,
  follow_up_date timestamptz,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE clinical_workflows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Healthcare providers can view their workflows"
  ON clinical_workflows FOR SELECT
  TO authenticated
  USING (
    auth.uid() = provider_id
    OR auth.uid() = patient_id
  );

CREATE POLICY "Healthcare providers can create workflows"
  ON clinical_workflows FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = provider_id
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'healthcare'
      AND profiles.verification_status = 'verified'
    )
  );

CREATE POLICY "Healthcare providers can update their workflows"
  ON clinical_workflows FOR UPDATE
  TO authenticated
  USING (auth.uid() = provider_id)
  WITH CHECK (auth.uid() = provider_id);

CREATE POLICY "Healthcare providers can delete their workflows"
  ON clinical_workflows FOR DELETE
  TO authenticated
  USING (auth.uid() = provider_id);

CREATE INDEX idx_clinical_workflows_provider ON clinical_workflows(provider_id);
CREATE INDEX idx_clinical_workflows_patient ON clinical_workflows(patient_id);
CREATE INDEX idx_clinical_workflows_status ON clinical_workflows(status);

CREATE OR REPLACE FUNCTION update_clinical_workflow_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_clinical_workflow_timestamp_trigger
  BEFORE UPDATE ON clinical_workflows
  FOR EACH ROW
  EXECUTE FUNCTION update_clinical_workflow_timestamp();