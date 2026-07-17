/*
  # Link Care Plans with Clinical Workflows

  1. Changes
    - Add care_plan_id to clinical_workflows table
    - Add workflow_id to care_plans table
    - Create functions to sync workflows and care plans
    - Add policies for cross-access

  2. Security
    - Maintain RLS policies
    - Allow healthcare providers to create care plans from workflows
    - Allow customers to view workflows linked to their care plans
*/

-- Add relationship columns
ALTER TABLE clinical_workflows 
ADD COLUMN IF NOT EXISTS care_plan_id uuid REFERENCES care_plans(id) ON DELETE SET NULL;

ALTER TABLE care_plans
ADD COLUMN IF NOT EXISTS workflow_id uuid REFERENCES clinical_workflows(id) ON DELETE SET NULL;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_clinical_workflows_care_plan ON clinical_workflows(care_plan_id);
CREATE INDEX IF NOT EXISTS idx_care_plans_workflow ON care_plans(workflow_id);

-- Function to create care plan from workflow
CREATE OR REPLACE FUNCTION create_care_plan_from_workflow(
  p_workflow_id uuid,
  p_title text,
  p_description text,
  p_end_date date DEFAULT NULL
)
RETURNS uuid AS $$
DECLARE
  v_workflow clinical_workflows;
  v_care_plan_id uuid;
  v_provider_name text;
BEGIN
  -- Get workflow details
  SELECT * INTO v_workflow
  FROM clinical_workflows
  WHERE id = p_workflow_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Workflow not found';
  END IF;

  -- Get provider name
  SELECT full_name INTO v_provider_name
  FROM profiles
  WHERE id = v_workflow.provider_id;

  -- Create care plan
  INSERT INTO care_plans (
    user_id,
    title,
    description,
    condition,
    created_by,
    start_date,
    end_date,
    status,
    workflow_id
  ) VALUES (
    v_workflow.patient_id,
    p_title,
    p_description,
    v_workflow.diagnosis,
    v_provider_name,
    CURRENT_DATE,
    p_end_date,
    'active',
    p_workflow_id
  )
  RETURNING id INTO v_care_plan_id;

  -- Link workflow to care plan
  UPDATE clinical_workflows
  SET care_plan_id = v_care_plan_id
  WHERE id = p_workflow_id;

  RETURN v_care_plan_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get workflows for a care plan
CREATE OR REPLACE FUNCTION get_care_plan_workflows(p_care_plan_id uuid)
RETURNS TABLE (
  id uuid,
  visit_type text,
  status text,
  chief_complaint text,
  diagnosis text,
  treatment_plan text,
  created_at timestamptz,
  provider_name text
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    cw.id,
    cw.visit_type,
    cw.status,
    cw.chief_complaint,
    cw.diagnosis,
    cw.treatment_plan,
    cw.created_at,
    p.full_name as provider_name
  FROM clinical_workflows cw
  JOIN profiles p ON p.id = cw.provider_id
  WHERE cw.care_plan_id = p_care_plan_id
  ORDER BY cw.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update RLS policies to allow care plan access to workflows
CREATE POLICY "Users can view workflows linked to their care plans"
  ON clinical_workflows FOR SELECT
  TO authenticated
  USING (
    care_plan_id IN (
      SELECT id FROM care_plans WHERE user_id = auth.uid()
    )
  );

-- Allow healthcare providers to create care plans for their patients
CREATE POLICY "Healthcare providers can create care plans for patients"
  ON care_plans FOR INSERT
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
      WHERE clinical_workflows.patient_id = care_plans.user_id
      AND clinical_workflows.provider_id = auth.uid()
    )
  );

-- Allow healthcare providers to update care plans they created
CREATE POLICY "Healthcare providers can update patient care plans"
  ON care_plans FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM clinical_workflows
      WHERE clinical_workflows.care_plan_id = care_plans.id
      AND clinical_workflows.provider_id = auth.uid()
    )
  );

-- Add trigger to update care plan when workflow diagnosis changes
CREATE OR REPLACE FUNCTION sync_workflow_to_care_plan()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.care_plan_id IS NOT NULL AND (
    OLD.diagnosis IS DISTINCT FROM NEW.diagnosis OR
    OLD.treatment_plan IS DISTINCT FROM NEW.treatment_plan
  ) THEN
    UPDATE care_plans
    SET 
      condition = NEW.diagnosis,
      description = NEW.treatment_plan,
      updated_at = now()
    WHERE id = NEW.care_plan_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS sync_workflow_to_care_plan_trigger ON clinical_workflows;
CREATE TRIGGER sync_workflow_to_care_plan_trigger
  AFTER UPDATE ON clinical_workflows
  FOR EACH ROW
  EXECUTE FUNCTION sync_workflow_to_care_plan();