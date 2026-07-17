/*
  # Fix Admin Healthcare Verification Functions Role Check

  1. Changes
    - Fix role check from 'healthcare_provider' to 'healthcare'
    - Also fix role check in get_verification_request_details from 'healthcare_provider' to 'healthcare'
    
  2. Notes
    - The profiles table uses 'healthcare' as the role value, not 'healthcare_provider'
*/

-- Function to get healthcare provider verification status including regulator verification
CREATE OR REPLACE FUNCTION admin_get_healthcare_provider_verification_status(p_provider_id uuid)
RETURNS jsonb
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id uuid;
  v_admin_role text;
  v_result jsonb;
  v_regulator_status text;
  v_regulator_verified_at timestamptz;
  v_regulator_name text;
BEGIN
  -- Get admin info
  v_admin_id := auth.uid();

  SELECT role INTO v_admin_role
  FROM profiles
  WHERE id = v_admin_id;

  -- Check if user is admin
  IF v_admin_role != 'admin' THEN
    RAISE EXCEPTION 'Only administrators can access this information';
  END IF;

  -- Get regulator verification status
  SELECT 
    rvr.status,
    rvr.reviewed_at,
    p_reg.full_name
  INTO 
    v_regulator_status,
    v_regulator_verified_at,
    v_regulator_name
  FROM regulator_verification_requests rvr
  LEFT JOIN profiles p_reg ON p_reg.id = rvr.reviewed_by
  WHERE rvr.healthcare_provider_id = p_provider_id
  ORDER BY rvr.created_at DESC
  LIMIT 1;

  -- Build comprehensive result
  SELECT jsonb_build_object(
    'provider', jsonb_build_object(
      'id', p.id,
      'name', COALESCE(p.full_name, p.first_name || ' ' || COALESCE(p.last_name, '')),
      'email', p.professional_email,
      'role', p.role,
      'entity_type', p.entity_type,
      'verification_status', p.verification_status,
      'verified_at', p.verified_at,
      'profile_completion', p.profile_completion_percentage
    ),
    'regulator_verification', jsonb_build_object(
      'status', COALESCE(v_regulator_status, 'not_submitted'),
      'verified_at', v_regulator_verified_at,
      'verified_by_regulator', v_regulator_name,
      'can_admin_verify', (v_regulator_status = 'approved')
    ),
    'specialization', jsonb_build_object(
      'id', s.id,
      'name', s.name
    ),
    'sub_specialty', p.sub_specialty,
    'licensing_authority', jsonb_build_object(
      'id', la.id,
      'name', la.name,
      'country', la.country
    ),
    'license_info', jsonb_build_object(
      'license_number', p.license_number,
      'registration_number', p.registration_number,
      'registration_date', p.registration_date,
      'expiration_date', p.license_expiration_date
    )
  ) INTO v_result
  FROM profiles p
  LEFT JOIN specializations s ON s.id = p.specialization_id
  LEFT JOIN licensing_authorities la ON la.id = p.licensing_authority_id
  WHERE p.id = p_provider_id;

  IF v_result IS NULL THEN
    RAISE EXCEPTION 'Healthcare provider not found';
  END IF;

  RETURN v_result;
END;
$$ LANGUAGE plpgsql;

-- Function for admin to verify healthcare provider (requires regulator approval)
CREATE OR REPLACE FUNCTION admin_verify_healthcare_provider(
  p_provider_id uuid,
  p_admin_notes text DEFAULT NULL
)
RETURNS jsonb
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id uuid;
  v_admin_role text;
  v_provider_name text;
  v_provider_role text;
  v_regulator_status text;
  v_result jsonb;
BEGIN
  -- Get admin info
  v_admin_id := auth.uid();

  SELECT role INTO v_admin_role
  FROM profiles
  WHERE id = v_admin_id;

  -- Check if user is admin
  IF v_admin_role != 'admin' THEN
    RAISE EXCEPTION 'Only administrators can verify healthcare providers';
  END IF;

  -- Get provider details
  SELECT COALESCE(full_name, first_name), role
  INTO v_provider_name, v_provider_role
  FROM profiles
  WHERE id = p_provider_id
  AND role = 'healthcare';

  IF v_provider_name IS NULL THEN
    RAISE EXCEPTION 'Healthcare provider not found';
  END IF;

  -- Check regulator verification status
  SELECT status INTO v_regulator_status
  FROM regulator_verification_requests
  WHERE healthcare_provider_id = p_provider_id
  ORDER BY created_at DESC
  LIMIT 1;

  -- Block admin verification if regulator hasn't approved
  IF v_regulator_status IS NULL THEN
    RAISE EXCEPTION 'Cannot verify: Healthcare provider has not submitted for regulator verification yet';
  END IF;

  IF v_regulator_status = 'pending' THEN
    RAISE EXCEPTION 'Cannot verify: Regulator verification is pending';
  END IF;

  IF v_regulator_status = 'under_review' THEN
    RAISE EXCEPTION 'Cannot verify: Regulator verification is under review';
  END IF;

  IF v_regulator_status = 'rejected' THEN
    RAISE EXCEPTION 'Cannot verify: Regulator has rejected this healthcare provider';
  END IF;

  IF v_regulator_status != 'approved' THEN
    RAISE EXCEPTION 'Cannot verify: Invalid regulator verification status';
  END IF;

  -- Update provider verification status
  UPDATE profiles
  SET 
    verification_status = 'verified',
    verified_at = now(),
    updated_at = now()
  WHERE id = p_provider_id;

  -- Create audit log
  INSERT INTO audit_logs (
    action,
    entity_type,
    entity_id,
    user_id,
    user_role,
    details
  ) VALUES (
    'verify',
    'healthcare',
    p_provider_id,
    v_admin_id,
    'admin',
    jsonb_build_object(
      'provider_id', p_provider_id,
      'provider_name', v_provider_name,
      'admin_notes', p_admin_notes,
      'regulator_status', v_regulator_status,
      'admin_id', v_admin_id,
      'timestamp', now()
    )
  );

  -- Build result
  v_result := jsonb_build_object(
    'success', true,
    'provider_id', p_provider_id,
    'provider_name', v_provider_name,
    'verification_status', 'verified',
    'message', format('Healthcare provider "%s" has been verified', v_provider_name)
  );

  RETURN v_result;
END;
$$ LANGUAGE plpgsql;

-- Function to get all healthcare providers with verification status
CREATE OR REPLACE FUNCTION admin_get_all_healthcare_providers(
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0,
  p_filter_status text DEFAULT NULL
)
RETURNS jsonb
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id uuid;
  v_admin_role text;
  v_result jsonb;
  v_total_count integer;
BEGIN
  -- Get admin info
  v_admin_id := auth.uid();

  SELECT role INTO v_admin_role
  FROM profiles
  WHERE id = v_admin_id;

  -- Check if user is admin
  IF v_admin_role != 'admin' THEN
    RAISE EXCEPTION 'Only administrators can access this information';
  END IF;

  -- Get total count
  SELECT COUNT(*) INTO v_total_count
  FROM profiles p
  WHERE p.role = 'healthcare'
  AND (p_filter_status IS NULL OR p.verification_status = p_filter_status);

  -- Get healthcare providers with verification details
  SELECT jsonb_build_object(
    'total_count', v_total_count,
    'providers', jsonb_agg(provider_data)
  ) INTO v_result
  FROM (
    SELECT jsonb_build_object(
      'id', p.id,
      'name', COALESCE(p.full_name, p.first_name || ' ' || COALESCE(p.last_name, '')),
      'email', p.professional_email,
      'entity_type', p.entity_type,
      'verification_status', p.verification_status,
      'verified_at', p.verified_at,
      'profile_completion', p.profile_completion_percentage,
      'specialization', s.name,
      'sub_specialty', p.sub_specialty,
      'licensing_authority', la.name,
      'regulator_verification_status', COALESCE(rvr.status, 'not_submitted'),
      'regulator_reviewed_at', rvr.reviewed_at,
      'created_at', p.created_at
    ) as provider_data
    FROM profiles p
    LEFT JOIN specializations s ON s.id = p.specialization_id
    LEFT JOIN licensing_authorities la ON la.id = p.licensing_authority_id
    LEFT JOIN LATERAL (
      SELECT status, reviewed_at
      FROM regulator_verification_requests
      WHERE healthcare_provider_id = p.id
      ORDER BY created_at DESC
      LIMIT 1
    ) rvr ON true
    WHERE p.role = 'healthcare'
    AND (p_filter_status IS NULL OR p.verification_status = p_filter_status)
    ORDER BY p.created_at DESC
    LIMIT p_limit
    OFFSET p_offset
  ) subquery;

  RETURN v_result;
END;
$$ LANGUAGE plpgsql;

-- Fix get_verification_request_details role check
CREATE OR REPLACE FUNCTION get_verification_request_details(p_request_id uuid)
RETURNS jsonb
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result jsonb;
BEGIN
  -- Check if caller is a verified regulator or the healthcare provider themselves
  IF NOT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND (
      (role = 'regulator' AND verification_status = 'verified')
      OR
      (role = 'healthcare')
    )
  ) THEN
    RAISE EXCEPTION 'Unauthorized access';
  END IF;

  SELECT jsonb_build_object(
    'request_id', rvr.id,
    'status', rvr.status,
    'submitted_at', rvr.submitted_at,
    'reviewed_at', rvr.reviewed_at,
    'review_notes', rvr.review_notes,
    'provider', jsonb_build_object(
      'id', p.id,
      'name', COALESCE(p.full_name, p.first_name || ' ' || COALESCE(p.last_name, '')),
      'email', p.professional_email,
      'entity_type', p.entity_type,
      'license_number', p.license_number,
      'registration_number', p.registration_number,
      'registration_date', p.registration_date,
      'license_expiration_date', p.license_expiration_date,
      'license_image_url', p.license_image_url
    ),
    'specialization', jsonb_build_object(
      'id', s.id,
      'name', s.name
    ),
    'sub_specialty', p.sub_specialty,
    'licensing_authority', jsonb_build_object(
      'id', la.id,
      'name', la.name,
      'country', la.country
    ),
    'location', jsonb_build_object(
      'country', c.name,
      'state', st.name,
      'city', ci.name
    ),
    'provider_data_snapshot', rvr.provider_data_snapshot
  ) INTO v_result
  FROM regulator_verification_requests rvr
  INNER JOIN profiles p ON p.id = rvr.healthcare_provider_id
  LEFT JOIN specializations s ON s.id = p.specialization_id
  LEFT JOIN licensing_authorities la ON la.id = rvr.licensing_authority_id
  LEFT JOIN countries c ON c.id = p.country_id
  LEFT JOIN states st ON st.id = p.state_id
  LEFT JOIN cities ci ON ci.id = p.city_id
  WHERE rvr.id = p_request_id
  AND (
    -- Regulator can see their own authority's requests
    rvr.licensing_authority_id IN (
      SELECT la2.id 
      FROM licensing_authorities la2
      WHERE la2.regulator_profile_id = auth.uid()
    )
    OR
    -- Provider can see their own request
    rvr.healthcare_provider_id = auth.uid()
  );

  IF v_result IS NULL THEN
    RAISE EXCEPTION 'Verification request not found or access denied';
  END IF;

  RETURN v_result;
END;
$$ LANGUAGE plpgsql;

-- Fix get_pending_verification_requests to use full_name
CREATE OR REPLACE FUNCTION get_pending_verification_requests()
RETURNS TABLE (
  request_id uuid,
  provider_id uuid,
  provider_name text,
  provider_email text,
  specialization text,
  sub_specialty text[],
  license_number text,
  registration_number text,
  submitted_at timestamptz,
  status text,
  provider_data jsonb
) 
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if caller is a verified regulator
  IF NOT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND role = 'regulator'
    AND verification_status = 'verified'
  ) THEN
    RAISE EXCEPTION 'Only verified regulators can access verification requests';
  END IF;

  RETURN QUERY
  SELECT 
    rvr.id as request_id,
    rvr.healthcare_provider_id as provider_id,
    COALESCE(p.full_name, p.first_name || ' ' || COALESCE(p.last_name, '')) as provider_name,
    p.professional_email as provider_email,
    s.name as specialization,
    p.sub_specialty,
    p.license_number,
    p.registration_number,
    rvr.submitted_at,
    rvr.status,
    rvr.provider_data_snapshot as provider_data
  FROM regulator_verification_requests rvr
  INNER JOIN profiles p ON p.id = rvr.healthcare_provider_id
  LEFT JOIN specializations s ON s.id = p.specialization_id
  WHERE rvr.licensing_authority_id IN (
    SELECT la.id 
    FROM licensing_authorities la
    WHERE la.regulator_profile_id = auth.uid()
  )
  AND rvr.status IN ('pending', 'under_review')
  ORDER BY rvr.submitted_at ASC;
END;
$$ LANGUAGE plpgsql;