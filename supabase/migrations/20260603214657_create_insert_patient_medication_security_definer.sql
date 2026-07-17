/*
  # Create SECURITY DEFINER function for prescribing medications

  ## Problem
  Direct INSERT into medications by a healthcare provider fails RLS because
  the provider's auth.uid() != the patient's user_id. RLS policies with
  subquery cross-references between clinical_workflows and medications
  are unreliable in PostgreSQL's row security evaluation context.

  ## Solution
  A SECURITY DEFINER function runs as the function owner (postgres/superuser),
  bypassing RLS entirely. Business rules are enforced inside the function:
    1. Caller must be authenticated and have role = 'healthcare'
    2. A clinical_workflows row must link caller → patient

  ## Changes
  - New function: insert_patient_medication(...)
    Returns the new medication's UUID on success.
    Raises an exception if the caller is not a healthcare provider or
    if no workflow links the provider to the patient.
*/

CREATE OR REPLACE FUNCTION insert_patient_medication(
  p_patient_id        uuid,
  p_name              text,
  p_dosage            text,
  p_frequency         text,
  p_route             text,
  p_start_date        date,
  p_end_date          date    DEFAULT NULL,
  p_prescribed_by     text    DEFAULT NULL,
  p_refills_remaining int     DEFAULT 0,
  p_instructions      text    DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_medication_id uuid;
BEGIN
  -- 1. Caller must be a healthcare provider
  IF NOT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
      AND role = 'healthcare'
  ) THEN
    RAISE EXCEPTION 'Access denied: caller is not a healthcare provider';
  END IF;

  -- 2. Provider must have a clinical workflow with this patient
  IF NOT EXISTS (
    SELECT 1 FROM clinical_workflows
    WHERE patient_id  = p_patient_id
      AND provider_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Access denied: no clinical workflow found for this patient';
  END IF;

  -- 3. Insert the medication (runs as function owner, bypasses RLS)
  INSERT INTO medications (
    user_id,
    name,
    dosage,
    frequency,
    route,
    start_date,
    end_date,
    prescribed_by,
    refills_remaining,
    instructions,
    is_active
  ) VALUES (
    p_patient_id,
    p_name,
    p_dosage,
    p_frequency,
    p_route,
    p_start_date,
    p_end_date,
    p_prescribed_by,
    p_refills_remaining,
    p_instructions,
    true
  )
  RETURNING id INTO v_medication_id;

  RETURN v_medication_id;
END;
$$;

-- Grant execute to authenticated users (the function itself enforces business rules)
GRANT EXECUTE ON FUNCTION insert_patient_medication TO authenticated;
