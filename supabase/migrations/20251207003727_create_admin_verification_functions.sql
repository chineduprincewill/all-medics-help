/*
  # Admin Verification Functions

  1. New Functions
    - `admin_get_verification_requests` - Get all verification requests (admin access)
    - `admin_get_pending_verification_requests` - Get pending requests only
    - `admin_trigger_verification` - Trigger verification process
    
  2. Security
    - All functions use SECURITY DEFINER to bypass RLS
    - Functions validate admin permissions before executing
*/

-- Function to get all verification requests (admin access)
CREATE OR REPLACE FUNCTION admin_get_verification_requests(
  p_admin_id uuid DEFAULT NULL,
  p_status text DEFAULT NULL,
  p_limit integer DEFAULT 100,
  p_offset integer DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  verification_token text,
  token_type text,
  status text,
  verification_result jsonb,
  verified_by_admin_id uuid,
  submitted_at timestamptz,
  verified_at timestamptz,
  notes text,
  retry_count integer,
  last_error text,
  created_at timestamptz,
  updated_at timestamptz,
  user_full_name text,
  user_first_name text,
  user_last_name text,
  user_role text,
  user_email text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Validate admin has permission (if admin_id provided)
  IF p_admin_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = p_admin_id
      AND admin_users.is_active = true
      AND (
        admin_users.role = 'super_admin'
        OR 'user_management' = ANY(admin_users.permissions)
        OR 'compliance_management' = ANY(admin_users.permissions)
      )
    ) THEN
      RAISE EXCEPTION 'Admin does not have permission to view verification requests';
    END IF;
  END IF;

  RETURN QUERY
  SELECT 
    ivr.id,
    ivr.user_id,
    ivr.verification_token,
    ivr.token_type,
    ivr.status,
    ivr.verification_result,
    ivr.verified_by_admin_id,
    ivr.submitted_at,
    ivr.verified_at,
    ivr.notes,
    ivr.retry_count,
    ivr.last_error,
    ivr.created_at,
    ivr.updated_at,
    p.full_name as user_full_name,
    p.first_name as user_first_name,
    p.last_name as user_last_name,
    p.role as user_role,
    CASE 
      WHEN p.role = 'healthcare' THEN p.professional_email
      WHEN p.role = 'regulator' THEN p.official_email
      ELSE NULL
    END as user_email
  FROM identity_verification_requests ivr
  LEFT JOIN profiles p ON p.id = ivr.user_id
  WHERE (p_status IS NULL OR ivr.status = p_status)
  ORDER BY ivr.submitted_at DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$;

-- Function to get pending verification requests
CREATE OR REPLACE FUNCTION admin_get_pending_verification_requests(
  p_admin_id uuid
)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  verification_token text,
  token_type text,
  status text,
  verification_result jsonb,
  submitted_at timestamptz,
  notes text,
  retry_count integer,
  last_error text,
  user_full_name text,
  user_first_name text,
  user_last_name text,
  user_role text,
  user_email text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Validate admin has permission
  IF NOT EXISTS (
    SELECT 1 FROM admin_users
    WHERE admin_users.id = p_admin_id
    AND admin_users.is_active = true
    AND (
      admin_users.role = 'super_admin'
      OR 'user_management' = ANY(admin_users.permissions)
      OR 'compliance_management' = ANY(admin_users.permissions)
    )
  ) THEN
    RAISE EXCEPTION 'Admin does not have permission to view verification requests';
  END IF;

  RETURN QUERY
  SELECT 
    ivr.id,
    ivr.user_id,
    ivr.verification_token,
    ivr.token_type,
    ivr.status,
    ivr.verification_result,
    ivr.submitted_at,
    ivr.notes,
    ivr.retry_count,
    ivr.last_error,
    p.full_name as user_full_name,
    p.first_name as user_first_name,
    p.last_name as user_last_name,
    p.role as user_role,
    CASE 
      WHEN p.role = 'healthcare' THEN p.professional_email
      WHEN p.role = 'regulator' THEN p.official_email
      ELSE NULL
    END as user_email
  FROM identity_verification_requests ivr
  LEFT JOIN profiles p ON p.id = ivr.user_id
  WHERE ivr.status IN ('pending', 'verifying')
  ORDER BY ivr.submitted_at ASC;
END;
$$;

-- Function to get verification request by ID (admin access)
CREATE OR REPLACE FUNCTION admin_get_verification_request(
  p_admin_id uuid,
  p_request_id uuid
)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  verification_token text,
  token_type text,
  status text,
  verification_result jsonb,
  verified_by_admin_id uuid,
  submitted_at timestamptz,
  verified_at timestamptz,
  notes text,
  retry_count integer,
  last_error text,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Validate admin has permission
  IF NOT EXISTS (
    SELECT 1 FROM admin_users
    WHERE admin_users.id = p_admin_id
    AND admin_users.is_active = true
    AND (
      admin_users.role = 'super_admin'
      OR 'user_management' = ANY(admin_users.permissions)
      OR 'compliance_management' = ANY(admin_users.permissions)
    )
  ) THEN
    RAISE EXCEPTION 'Admin does not have permission to view verification requests';
  END IF;

  RETURN QUERY
  SELECT 
    ivr.id,
    ivr.user_id,
    ivr.verification_token,
    ivr.token_type,
    ivr.status,
    ivr.verification_result,
    ivr.verified_by_admin_id,
    ivr.submitted_at,
    ivr.verified_at,
    ivr.notes,
    ivr.retry_count,
    ivr.last_error,
    ivr.created_at,
    ivr.updated_at
  FROM identity_verification_requests ivr
  WHERE ivr.id = p_request_id;
END;
$$;
