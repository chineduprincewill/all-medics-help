-- Mark get_workflow_profile_ids as STABLE so PostgreSQL can cache the result
-- within a single query execution, avoiding repeated scans of clinical_workflows
-- on every profile row check.
CREATE OR REPLACE FUNCTION get_workflow_profile_ids(user_id uuid)
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT provider_id FROM clinical_workflows WHERE patient_id = user_id
  UNION
  SELECT patient_id  FROM clinical_workflows WHERE provider_id = user_id;
$$;
