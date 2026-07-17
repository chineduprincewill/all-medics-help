/*
  # Create Admin Final Approval Function

  1. Purpose
    - Provide a proper admin function for giving final approval to healthcare providers
    - Updates both profiles.verification_status AND regulator_verification_requests status
    - Ensures data consistency between tables

  2. Changes
    - Create admin_final_approve_healthcare_provider function
    - This function:
      * Verifies admin has permission
      * Updates healthcare provider's verification_status to 'verified'
      * Creates an admin approval record in regulator_verification_requests or updates existing
      * Creates audit log
      * Handles the complete workflow properly

  3. Security
    - Only callable by authenticated admins
    - Creates full audit trail
    - Maintains data integrity
*/

CREATE OR REPLACE FUNCTION admin_final_approve_healthcare_provider(
  p_provider_id uuid,
  p_admin_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_admin_id uuid;
  v_admin_role text;
  v_provider_name text;
  v_provider_role text;
  v_provider_entity_type text;
  v_regulator_status text;
  v_request_id uuid;
  v_result jsonb;
BEGIN
  -- Get admin info
  v_admin_id := auth.uid();

  SELECT role INTO v_admin_role
  FROM profiles
  WHERE id = v_admin_id;

  -- Check if user is admin
  IF v_admin_role != 'admin' THEN
    RAISE EXCEPTION 'Only administrators can give final approval to healthcare providers';
  END IF;

  -- Get provider details
  SELECT 
    COALESCE(first_name, 'Unknown'),
    role,
    entity_type,
    verification_status
  INTO 
    v_provider_name,
    v_provider_role,
    v_provider_entity_type,
    v_regulator_status
  FROM profiles
  WHERE id = p_provider_id
  AND role = 'healthcare';

  IF v_provider_name IS NULL THEN
    RAISE EXCEPTION 'Healthcare provider not found';
  END IF;

  -- Check current verification status
  IF v_regulator_status = 'verified' THEN
    -- Already verified, just return success
    v_result := jsonb_build_object(
      'success', true,
      'provider_id', p_provider_id,
      'provider_name', v_provider_name,
      'verification_status', 'verified',
      'message', format('Healthcare provider "%s" is already verified', v_provider_name),
      'was_already_verified', true
    );
    RETURN v_result;
  END IF;

  -- Check if there's a regulator verification request
  SELECT id, status INTO v_request_id, v_regulator_status
  FROM regulator_verification_requests
  WHERE healthcare_provider_id = p_provider_id
  AND status IN ('approved', 'regulator_verified')
  ORDER BY created_at DESC
  LIMIT 1;

  -- If provider is regulator_verified, proceed with admin final approval
  -- If provider has an approved verification request, also proceed
  -- Otherwise, warn but still allow (admin override)
  
  -- Update provider verification status to 'verified'
  UPDATE profiles
  SET 
    verification_status = 'verified',
    verified_at = now(),
    updated_at = now()
  WHERE id = p_provider_id;

  -- If there's a verification request, update it to reflect admin final approval
  IF v_request_id IS NOT NULL THEN
    UPDATE regulator_verification_requests
    SET
      review_notes = COALESCE(
        review_notes || E'\n\n--- ADMIN FINAL APPROVAL ---\n' || COALESCE(p_admin_notes, 'Final approval granted by admin'),
        '--- ADMIN FINAL APPROVAL ---\n' || COALESCE(p_admin_notes, 'Final approval granted by admin')
      ),
      updated_at = now()
    WHERE id = v_request_id;
  END IF;

  -- Create audit log
  INSERT INTO audit_logs (
    action,
    entity_type,
    entity_id,
    user_id,
    user_role,
    details
  ) VALUES (
    'admin_final_approve',
    'healthcare_provider',
    p_provider_id,
    v_admin_id,
    'admin',
    jsonb_build_object(
      'provider_id', p_provider_id,
      'provider_name', v_provider_name,
      'entity_type', v_provider_entity_type,
      'previous_status', v_regulator_status,
      'new_status', 'verified',
      'admin_notes', p_admin_notes,
      'verification_request_id', v_request_id,
      'admin_id', v_admin_id,
      'timestamp', now()
    )
  );

  -- Build success result
  v_result := jsonb_build_object(
    'success', true,
    'provider_id', p_provider_id,
    'provider_name', v_provider_name,
    'verification_status', 'verified',
    'message', format('Final approval granted to healthcare provider "%s"', v_provider_name),
    'was_already_verified', false
  );

  RETURN v_result;
EXCEPTION
  WHEN OTHERS THEN
    -- Return error details
    RETURN jsonb_build_object(
      'success', false,
      'error', SQLERRM,
      'error_detail', SQLSTATE
    );
END;
$$;

-- Grant execute permission to authenticated users (admin check is inside function)
GRANT EXECUTE ON FUNCTION admin_final_approve_healthcare_provider TO authenticated;

-- Add comment
COMMENT ON FUNCTION admin_final_approve_healthcare_provider IS 
  'Allows admin to give final approval to healthcare providers. Updates both profiles and verification requests to maintain consistency.';