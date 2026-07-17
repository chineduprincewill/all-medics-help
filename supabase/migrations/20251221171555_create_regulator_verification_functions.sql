/*
  # Create Regulator Verification Functions

  1. New Functions
    - `get_pending_verification_requests()` - Get all pending requests for the regulator's licensing authority
    - `approve_healthcare_provider()` - Approve a healthcare provider verification request
    - `reject_healthcare_provider()` - Reject a healthcare provider verification request
    - `get_verification_request_details()` - Get detailed information about a verification request

  2. Security
    - All functions require authenticated regulator with verified status
    - Functions check that regulator owns the licensing authority

  3. Notes
    - When approved, updates the healthcare provider's verification_status to 'regulator_verified'
    - When rejected, provider remains unverified and can resubmit
*/

-- Function to get pending verification requests for a regulator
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
    p.first_name || ' ' || COALESCE(p.last_name, '') as provider_name,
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

-- Function to approve healthcare provider
CREATE OR REPLACE FUNCTION approve_healthcare_provider(
  p_request_id uuid,
  p_review_notes text DEFAULT NULL
)
RETURNS jsonb
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_provider_id uuid;
  v_authority_id uuid;
  v_result jsonb;
BEGIN
  -- Check if caller is a verified regulator
  IF NOT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND role = 'regulator'
    AND verification_status = 'verified'
  ) THEN
    RAISE EXCEPTION 'Only verified regulators can approve verification requests';
  END IF;

  -- Get request details and verify ownership
  SELECT healthcare_provider_id, licensing_authority_id
  INTO v_provider_id, v_authority_id
  FROM regulator_verification_requests
  WHERE id = p_request_id
  AND licensing_authority_id IN (
    SELECT la.id 
    FROM licensing_authorities la
    WHERE la.regulator_profile_id = auth.uid()
  );

  IF v_provider_id IS NULL THEN
    RAISE EXCEPTION 'Verification request not found or you do not have permission to approve it';
  END IF;

  -- Update the verification request
  UPDATE regulator_verification_requests
  SET 
    status = 'approved',
    reviewed_at = now(),
    reviewed_by = auth.uid(),
    review_notes = p_review_notes,
    updated_at = now()
  WHERE id = p_request_id;

  -- Update the healthcare provider's verification status
  UPDATE profiles
  SET 
    verification_status = 'regulator_verified',
    verified_at = now(),
    updated_at = now()
  WHERE id = v_provider_id;

  v_result := jsonb_build_object(
    'success', true,
    'message', 'Healthcare provider approved successfully',
    'provider_id', v_provider_id,
    'request_id', p_request_id
  );

  RETURN v_result;
END;
$$ LANGUAGE plpgsql;

-- Function to reject healthcare provider
CREATE OR REPLACE FUNCTION reject_healthcare_provider(
  p_request_id uuid,
  p_review_notes text
)
RETURNS jsonb
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_provider_id uuid;
  v_authority_id uuid;
  v_result jsonb;
BEGIN
  -- Check if caller is a verified regulator
  IF NOT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND role = 'regulator'
    AND verification_status = 'verified'
  ) THEN
    RAISE EXCEPTION 'Only verified regulators can reject verification requests';
  END IF;

  -- Validate review notes are provided
  IF p_review_notes IS NULL OR trim(p_review_notes) = '' THEN
    RAISE EXCEPTION 'Review notes are required when rejecting a verification request';
  END IF;

  -- Get request details and verify ownership
  SELECT healthcare_provider_id, licensing_authority_id
  INTO v_provider_id, v_authority_id
  FROM regulator_verification_requests
  WHERE id = p_request_id
  AND licensing_authority_id IN (
    SELECT la.id 
    FROM licensing_authorities la
    WHERE la.regulator_profile_id = auth.uid()
  );

  IF v_provider_id IS NULL THEN
    RAISE EXCEPTION 'Verification request not found or you do not have permission to reject it';
  END IF;

  -- Update the verification request
  UPDATE regulator_verification_requests
  SET 
    status = 'rejected',
    reviewed_at = now(),
    reviewed_by = auth.uid(),
    review_notes = p_review_notes,
    updated_at = now()
  WHERE id = p_request_id;

  v_result := jsonb_build_object(
    'success', true,
    'message', 'Healthcare provider verification rejected',
    'provider_id', v_provider_id,
    'request_id', p_request_id
  );

  RETURN v_result;
END;
$$ LANGUAGE plpgsql;

-- Function to get verification request details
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
      (role = 'healthcare_provider')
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
      'name', p.first_name || ' ' || COALESCE(p.last_name, ''),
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