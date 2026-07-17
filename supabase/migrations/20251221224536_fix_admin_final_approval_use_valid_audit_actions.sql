/*
  # Fix Admin Final Approval - Use Valid Audit Log Actions

  1. Problem
    - Function tries to use 'admin_final_approve' action which violates check constraint
    - Function tries to use 'completed' status which violates check constraint
    - audit_logs only allows: 'create', 'update', 'delete', 'view' for actions
    - audit_logs only allows: 'pending', 'approved', 'flagged' for status
    
  2. Solution
    - Use 'update' action since we're updating verification status
    - Use 'approved' status since this is an approval action
*/

DROP FUNCTION IF EXISTS admin_final_approve_healthcare_provider(uuid, uuid, text);

CREATE OR REPLACE FUNCTION admin_final_approve_healthcare_provider(
  p_admin_id uuid,
  p_provider_id uuid,
  p_admin_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_admin_role text;
  v_admin_email text;
  v_provider_name text;
  v_provider_role text;
  v_provider_entity_type text;
  v_current_status text;
  v_regulator_status text;
  v_request_id uuid;
  v_result jsonb;
BEGIN
  -- Verify admin exists and get details
  SELECT 
    role,
    email
  INTO v_admin_role, v_admin_email
  FROM admin_users
  WHERE id = p_admin_id
    AND is_active = true;

  -- Check if admin was found
  IF v_admin_role IS NULL THEN
    RAISE EXCEPTION 'Admin not found or inactive';
  END IF;

  -- Check if admin has permission (super_admin or user_management permission)
  IF v_admin_role != 'super_admin' THEN
    IF NOT EXISTS (
      SELECT 1 FROM admin_users
      WHERE id = p_admin_id
        AND 'user_management' = ANY(permissions)
    ) THEN
      RAISE EXCEPTION 'Admin does not have permission to give final approval';
    END IF;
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
    v_current_status
  FROM profiles
  WHERE id = p_provider_id
    AND role = 'healthcare';

  IF v_provider_name IS NULL THEN
    RAISE EXCEPTION 'Healthcare provider not found';
  END IF;

  -- Check current verification status
  IF v_current_status = 'verified' THEN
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

  -- Create audit log with valid action and status
  INSERT INTO audit_logs (
    action,
    entity_type,
    entity_id,
    user_id,
    user_role,
    details,
    status
  ) VALUES (
    'update',  -- Use 'update' instead of 'admin_final_approve'
    'healthcare_provider',
    p_provider_id,
    p_admin_id,
    'admin',
    jsonb_build_object(
      'action_type', 'admin_final_approval',
      'admin_id', p_admin_id,
      'admin_email', v_admin_email,
      'admin_role', v_admin_role,
      'provider_id', p_provider_id,
      'provider_name', v_provider_name,
      'entity_type', v_provider_entity_type,
      'previous_status', v_current_status,
      'new_status', 'verified',
      'admin_notes', p_admin_notes,
      'verification_request_id', v_request_id,
      'timestamp', now()
    ),
    'approved'  -- Use 'approved' instead of 'completed'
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

-- Grant execute permission
GRANT EXECUTE ON FUNCTION admin_final_approve_healthcare_provider TO authenticated;

-- Add comment
COMMENT ON FUNCTION admin_final_approve_healthcare_provider IS 
  'Allows admin to give final approval to healthcare providers. Uses valid audit log action and status values.';