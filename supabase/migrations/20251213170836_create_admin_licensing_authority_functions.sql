/*
  # Create Admin Functions for Licensing Authority Management

  1. New Functions
    - get_pending_licensing_authorities: Get all unverified licensing authorities
    - verify_licensing_authority: Verify a licensing authority
    - reject_licensing_authority: Reject/unverify a licensing authority

  2. Security
    - Functions are restricted to admin users only (checked via admin session)
*/

-- Function to get all licensing authorities (pending and verified) for admin review
CREATE OR REPLACE FUNCTION get_licensing_authorities_for_admin(
  p_admin_id uuid,
  p_verification_status text DEFAULT 'all'
)
RETURNS TABLE (
  id uuid,
  name text,
  country text,
  website text,
  regulator_profile_id uuid,
  regulator_name text,
  regulator_email text,
  regulator_account_status text,
  regulator_verification_status text,
  is_verified boolean,
  verified_at timestamptz,
  verified_by uuid,
  verified_by_email text,
  created_at timestamptz,
  updated_at timestamptz
) AS $$
BEGIN
  -- Verify admin has permission
  IF NOT EXISTS (
    SELECT 1 FROM admin_users
    WHERE admin_users.id = p_admin_id
    AND admin_users.is_active = true
    AND admin_users.role IN ('super_admin', 'platform_admin', 'compliance_officer')
  ) THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required';
  END IF;

  RETURN QUERY
  SELECT 
    la.id,
    la.name,
    la.country,
    la.website,
    la.regulator_profile_id,
    rp.full_name as regulator_name,
    rp.official_email as regulator_email,
    rp.account_status as regulator_account_status,
    rp.verification_status as regulator_verification_status,
    la.is_verified,
    la.verified_at,
    la.verified_by,
    au.email as verified_by_email,
    la.created_at,
    la.updated_at
  FROM licensing_authorities la
  LEFT JOIN profiles rp ON la.regulator_profile_id = rp.id
  LEFT JOIN admin_users au ON la.verified_by = au.id
  WHERE 
    CASE 
      WHEN p_verification_status = 'pending' THEN la.is_verified = false
      WHEN p_verification_status = 'verified' THEN la.is_verified = true
      ELSE true
    END
  ORDER BY 
    CASE WHEN la.is_verified THEN 1 ELSE 0 END,
    la.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to verify a licensing authority
CREATE OR REPLACE FUNCTION verify_licensing_authority(
  p_admin_id uuid,
  p_authority_id uuid,
  p_notes text DEFAULT NULL
)
RETURNS json AS $$
DECLARE
  v_result json;
  v_admin_email text;
BEGIN
  -- Verify admin has permission
  IF NOT EXISTS (
    SELECT 1 FROM admin_users
    WHERE admin_users.id = p_admin_id
    AND admin_users.is_active = true
    AND admin_users.role IN ('super_admin', 'platform_admin', 'compliance_officer')
  ) THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required';
  END IF;

  -- Get admin email for logging
  SELECT email INTO v_admin_email
  FROM admin_users
  WHERE id = p_admin_id;

  -- Update the licensing authority
  UPDATE licensing_authorities
  SET 
    is_verified = true,
    verified_at = now(),
    verified_by = p_admin_id,
    updated_at = now()
  WHERE id = p_authority_id;

  -- Check if update was successful
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Licensing authority not found';
  END IF;

  -- Log the action in activity_logs if the table exists
  BEGIN
    INSERT INTO activity_logs (
      actor_type,
      actor_id,
      action,
      resource_type,
      resource_id,
      details,
      created_at
    ) VALUES (
      'admin',
      p_admin_id,
      'verify_licensing_authority',
      'licensing_authority',
      p_authority_id,
      json_build_object(
        'admin_email', v_admin_email,
        'notes', p_notes,
        'verified_at', now()
      ),
      now()
    );
  EXCEPTION WHEN undefined_table THEN
    -- activity_logs table doesn't exist, skip logging
    NULL;
  END;

  -- Return success response
  SELECT json_build_object(
    'success', true,
    'message', 'Licensing authority verified successfully',
    'authority_id', p_authority_id,
    'verified_by', v_admin_email,
    'verified_at', now()
  ) INTO v_result;

  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to unverify/reject a licensing authority
CREATE OR REPLACE FUNCTION unverify_licensing_authority(
  p_admin_id uuid,
  p_authority_id uuid,
  p_reason text DEFAULT NULL
)
RETURNS json AS $$
DECLARE
  v_result json;
  v_admin_email text;
BEGIN
  -- Verify admin has permission
  IF NOT EXISTS (
    SELECT 1 FROM admin_users
    WHERE admin_users.id = p_admin_id
    AND admin_users.is_active = true
    AND admin_users.role IN ('super_admin', 'platform_admin', 'compliance_officer')
  ) THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required';
  END IF;

  -- Get admin email for logging
  SELECT email INTO v_admin_email
  FROM admin_users
  WHERE id = p_admin_id;

  -- Update the licensing authority
  UPDATE licensing_authorities
  SET 
    is_verified = false,
    verified_at = NULL,
    verified_by = NULL,
    updated_at = now()
  WHERE id = p_authority_id;

  -- Check if update was successful
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Licensing authority not found';
  END IF;

  -- Log the action
  BEGIN
    INSERT INTO activity_logs (
      actor_type,
      actor_id,
      action,
      resource_type,
      resource_id,
      details,
      created_at
    ) VALUES (
      'admin',
      p_admin_id,
      'unverify_licensing_authority',
      'licensing_authority',
      p_authority_id,
      json_build_object(
        'admin_email', v_admin_email,
        'reason', p_reason,
        'unverified_at', now()
      ),
      now()
    );
  EXCEPTION WHEN undefined_table THEN
    NULL;
  END;

  -- Return success response
  SELECT json_build_object(
    'success', true,
    'message', 'Licensing authority verification removed',
    'authority_id', p_authority_id,
    'unverified_by', v_admin_email,
    'unverified_at', now()
  ) INTO v_result;

  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;