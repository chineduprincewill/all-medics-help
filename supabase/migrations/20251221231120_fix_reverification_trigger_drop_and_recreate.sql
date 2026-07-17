/*
  # Fix Re-verification Trigger - Drop and Recreate with Correct Column Name

  1. Problem
    - The helper function was using 'provider_data' but the actual column is 'provider_data_snapshot'
    
  2. Solution
    - Drop and recreate the helper function with the correct column name
*/

-- Drop the old function first
DROP FUNCTION IF EXISTS create_verification_request_internal(uuid, uuid, uuid, jsonb);

-- Recreate with correct column name
CREATE OR REPLACE FUNCTION create_verification_request_internal(
  p_healthcare_provider_id uuid,
  p_regulator_id uuid,
  p_licensing_authority_id uuid,
  p_provider_data_snapshot jsonb
)
RETURNS uuid AS $$
DECLARE
  v_request_id uuid;
BEGIN
  -- Insert the verification request (RLS is bypassed due to SECURITY DEFINER)
  INSERT INTO regulator_verification_requests (
    healthcare_provider_id,
    regulator_id,
    licensing_authority_id,
    status,
    submitted_at,
    provider_data_snapshot
  ) VALUES (
    p_healthcare_provider_id,
    p_regulator_id,
    p_licensing_authority_id,
    'pending',
    now(),
    p_provider_data_snapshot
  )
  RETURNING id INTO v_request_id;
  
  RETURN v_request_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION create_verification_request_internal IS 
  'Internal helper function to create verification requests while bypassing RLS. Only to be called from trusted trigger functions.';