/*
  # Add Function to Get Provider Verification Status with Review Notes

  1. New Functions
    - `get_provider_verification_status()` - Get healthcare provider's latest verification request with review notes
    
  2. Returns
    - Latest verification request details
    - Review notes from regulator
    - Verification status
    - Regulator information
    
  3. Security
    - Provider can only see their own verification status
    - Authenticated users only
*/

-- Function to get healthcare provider's verification status with review notes
CREATE OR REPLACE FUNCTION get_provider_verification_status()
RETURNS jsonb
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result jsonb;
  v_user_id uuid;
  v_user_role text;
BEGIN
  -- Get user info
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  
  SELECT role INTO v_user_role
  FROM profiles
  WHERE id = v_user_id;
  
  IF v_user_role != 'healthcare_provider' THEN
    RAISE EXCEPTION 'Only healthcare providers can access this function';
  END IF;
  
  -- Get latest verification request with details
  SELECT jsonb_build_object(
    'request_id', rvr.id,
    'status', rvr.status,
    'submitted_at', rvr.submitted_at,
    'reviewed_at', rvr.reviewed_at,
    'review_notes', rvr.review_notes,
    'regulator', jsonb_build_object(
      'name', COALESCE(p_reg.first_name || ' ' || COALESCE(p_reg.last_name, ''), 'N/A'),
      'email', p_reg.professional_email
    ),
    'licensing_authority', jsonb_build_object(
      'name', la.name,
      'country', la.country
    ),
    'provider_verification_status', p.verification_status
  ) INTO v_result
  FROM regulator_verification_requests rvr
  LEFT JOIN profiles p ON p.id = rvr.healthcare_provider_id
  LEFT JOIN profiles p_reg ON p_reg.id = rvr.reviewed_by
  LEFT JOIN licensing_authorities la ON la.id = rvr.licensing_authority_id
  WHERE rvr.healthcare_provider_id = v_user_id
  ORDER BY rvr.created_at DESC
  LIMIT 1;
  
  -- Return null if no verification request exists
  IF v_result IS NULL THEN
    SELECT jsonb_build_object(
      'status', 'not_submitted',
      'provider_verification_status', p.verification_status
    ) INTO v_result
    FROM profiles p
    WHERE p.id = v_user_id;
  END IF;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql;