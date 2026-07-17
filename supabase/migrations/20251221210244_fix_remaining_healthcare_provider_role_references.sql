/*
  # Fix Remaining Healthcare Provider Role References

  1. Changes
    - Update get_verification_request_details() to use 'healthcare' instead of 'healthcare_provider'
    
  2. Security
    - No security changes
    
  3. Notes
    - Completes the role reference fix across all verification functions
*/

-- Fix get_verification_request_details function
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