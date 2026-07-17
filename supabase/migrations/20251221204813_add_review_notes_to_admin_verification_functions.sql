/*
  # Add Review Notes to Admin Verification Functions

  1. Changes
    - Update `admin_get_healthcare_provider_verification_status()` to include regulator review notes
    - Update `admin_get_all_healthcare_providers()` to include latest review notes
    
  2. Security
    - No security changes, functions remain admin-only
    
  3. Notes
    - Allows admins to see regulator feedback and notes before making final verification decision
    - Improves transparency in the verification workflow
*/

-- Update function to include review notes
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
  v_review_notes text;
  v_request_submitted_at timestamptz;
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

  -- Get regulator verification status with notes
  SELECT 
    rvr.status,
    rvr.reviewed_at,
    rvr.submitted_at,
    rvr.review_notes,
    p_reg.first_name || ' ' || COALESCE(p_reg.last_name, '')
  INTO 
    v_regulator_status,
    v_regulator_verified_at,
    v_request_submitted_at,
    v_review_notes,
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
      'name', p.first_name || ' ' || COALESCE(p.last_name, ''),
      'email', p.professional_email,
      'role', p.role,
      'entity_type', p.entity_type,
      'verification_status', p.verification_status,
      'verified_at', p.verified_at,
      'profile_completion', p.profile_completion_percentage
    ),
    'regulator_verification', jsonb_build_object(
      'status', COALESCE(v_regulator_status, 'not_submitted'),
      'submitted_at', v_request_submitted_at,
      'verified_at', v_regulator_verified_at,
      'verified_by_regulator', v_regulator_name,
      'review_notes', v_review_notes,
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

-- Update function to include review notes in provider list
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
  WHERE p.role = 'healthcare_provider'
  AND (p_filter_status IS NULL OR p.verification_status = p_filter_status);

  -- Get healthcare providers with verification details
  SELECT jsonb_build_object(
    'total_count', v_total_count,
    'providers', jsonb_agg(provider_data)
  ) INTO v_result
  FROM (
    SELECT jsonb_build_object(
      'id', p.id,
      'name', p.first_name || ' ' || COALESCE(p.last_name, ''),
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
      'regulator_review_notes', rvr.review_notes,
      'created_at', p.created_at
    ) as provider_data
    FROM profiles p
    LEFT JOIN specializations s ON s.id = p.specialization_id
    LEFT JOIN licensing_authorities la ON la.id = p.licensing_authority_id
    LEFT JOIN LATERAL (
      SELECT status, reviewed_at, review_notes
      FROM regulator_verification_requests
      WHERE healthcare_provider_id = p.id
      ORDER BY created_at DESC
      LIMIT 1
    ) rvr ON true
    WHERE p.role = 'healthcare_provider'
    AND (p_filter_status IS NULL OR p.verification_status = p_filter_status)
    ORDER BY p.created_at DESC
    LIMIT p_limit
    OFFSET p_offset
  ) subquery;

  RETURN v_result;
END;
$$ LANGUAGE plpgsql;