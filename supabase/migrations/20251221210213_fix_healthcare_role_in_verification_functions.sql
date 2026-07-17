/*
  # Fix Healthcare Role References in Verification Functions

  1. Changes
    - Update all functions and triggers to use 'healthcare' instead of 'healthcare_provider'
    - Fix: get_provider_verification_status()
    - Fix: auto_create_regulator_verification_request()
    - Fix: revert_verification_on_license_update()
    - Fix: admin_verify_healthcare_provider()
    - Fix: admin_get_all_healthcare_providers()
    
  2. Security
    - No security changes
    
  3. Notes
    - The actual role stored in database is 'healthcare' not 'healthcare_provider'
    - This fixes the functions to work with the correct role value
*/

-- Fix get_provider_verification_status function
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
  
  IF v_user_role != 'healthcare' THEN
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

-- Fix auto_create_regulator_verification_request function
CREATE OR REPLACE FUNCTION auto_create_regulator_verification_request()
RETURNS TRIGGER AS $$
DECLARE
  v_regulator_id uuid;
  v_existing_request uuid;
BEGIN
  -- Only proceed if this is a healthcare provider with 100% completion
  IF NEW.role = 'healthcare' 
     AND NEW.profile_completion_percentage = 100 
     AND NEW.licensing_authority_id IS NOT NULL
     AND (
       -- First time reaching 100%
       (OLD.profile_completion_percentage IS NULL OR OLD.profile_completion_percentage < 100)
       OR
       -- Was rejected and profile is now complete again (could have updated after rejection)
       (OLD.verification_status = 'rejected' AND NEW.verification_status = 'pending')
     ) THEN
    
    -- Get the regulator_id from licensing_authorities
    SELECT regulator_profile_id INTO v_regulator_id
    FROM licensing_authorities
    WHERE id = NEW.licensing_authority_id;

    -- Check if there's already a pending or under_review request
    SELECT id INTO v_existing_request
    FROM regulator_verification_requests
    WHERE healthcare_provider_id = NEW.id
      AND status IN ('pending', 'under_review')
    LIMIT 1;

    -- Only create if no existing pending/under_review request
    IF v_existing_request IS NULL AND v_regulator_id IS NOT NULL THEN
      -- Mark any rejected requests as superseded
      UPDATE regulator_verification_requests
      SET 
        status = 'superseded',
        review_notes = 'Provider completed profile and resubmitted for verification',
        updated_at = now()
      WHERE healthcare_provider_id = NEW.id
        AND status = 'rejected';

      INSERT INTO regulator_verification_requests (
        healthcare_provider_id,
        regulator_id,
        licensing_authority_id,
        status,
        submitted_at,
        provider_data_snapshot
      ) VALUES (
        NEW.id,
        v_regulator_id,
        NEW.licensing_authority_id,
        'pending',
        now(),
        jsonb_build_object(
          'first_name', NEW.first_name,
          'last_name', NEW.last_name,
          'specialization_id', NEW.specialization_id,
          'sub_specialty', NEW.sub_specialty,
          'license_number', NEW.license_number,
          'registration_number', NEW.registration_number,
          'registration_date', NEW.registration_date,
          'license_expiration_date', NEW.license_expiration_date,
          'license_image_url', NEW.license_image_url,
          'country_id', NEW.country_id,
          'state_id', NEW.state_id,
          'city_id', NEW.city_id,
          'professional_email', NEW.professional_email,
          'entity_type', NEW.entity_type
        )
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fix revert_verification_on_license_update function
CREATE OR REPLACE FUNCTION revert_verification_on_license_update()
RETURNS TRIGGER AS $$
DECLARE
  v_regulator_id uuid;
BEGIN
  -- Only proceed if this is a healthcare provider
  IF NEW.role = 'healthcare' 
     AND (
       -- For verified/regulator_verified providers updating license
       (OLD.verification_status IN ('verified', 'regulator_verified')
        AND (OLD.license_number IS DISTINCT FROM NEW.license_number
             OR OLD.license_expiration_date IS DISTINCT FROM NEW.license_expiration_date))
       OR
       -- For rejected providers updating license (give them another chance)
       (OLD.verification_status = 'rejected'
        AND (OLD.license_number IS DISTINCT FROM NEW.license_number
             OR OLD.license_expiration_date IS DISTINCT FROM NEW.license_expiration_date
             OR OLD.registration_number IS DISTINCT FROM NEW.registration_number))
     ) THEN
    
    -- Revert verification status to pending
    NEW.verification_status := 'pending';
    NEW.verified_at := NULL;

    -- Mark all existing verification requests as superseded
    UPDATE regulator_verification_requests
    SET 
      status = 'superseded',
      review_notes = CASE 
        WHEN status = 'rejected' 
        THEN 'Provider updated license information and resubmitted for verification'
        ELSE 'License information was updated, new verification required'
      END,
      updated_at = now()
    WHERE healthcare_provider_id = NEW.id
      AND status IN ('pending', 'under_review', 'approved', 'rejected');

    -- Get the regulator_id from licensing_authorities
    SELECT regulator_profile_id INTO v_regulator_id
    FROM licensing_authorities
    WHERE id = NEW.licensing_authority_id;

    -- Create new verification request if profile is complete and regulator exists
    IF NEW.profile_completion_percentage = 100 AND v_regulator_id IS NOT NULL THEN
      INSERT INTO regulator_verification_requests (
        healthcare_provider_id,
        regulator_id,
        licensing_authority_id,
        status,
        submitted_at,
        provider_data_snapshot
      ) VALUES (
        NEW.id,
        v_regulator_id,
        NEW.licensing_authority_id,
        'pending',
        now(),
        jsonb_build_object(
          'first_name', NEW.first_name,
          'last_name', NEW.last_name,
          'specialization_id', NEW.specialization_id,
          'sub_specialty', NEW.sub_specialty,
          'license_number', NEW.license_number,
          'registration_number', NEW.registration_number,
          'registration_date', NEW.registration_date,
          'license_expiration_date', NEW.license_expiration_date,
          'license_image_url', NEW.license_image_url,
          'country_id', NEW.country_id,
          'state_id', NEW.state_id,
          'city_id', NEW.city_id,
          'professional_email', NEW.professional_email,
          'entity_type', NEW.entity_type,
          'update_reason', CASE 
            WHEN OLD.verification_status = 'rejected' 
            THEN 'Resubmission after rejection with updated license information'
            ELSE 'License information updated'
          END
        )
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fix admin_verify_healthcare_provider function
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
  SELECT first_name, role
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
    'healthcare_provider',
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

-- Fix admin_get_all_healthcare_providers function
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
    WHERE p.role = 'healthcare'
    AND (p_filter_status IS NULL OR p.verification_status = p_filter_status)
    ORDER BY p.created_at DESC
    LIMIT p_limit
    OFFSET p_offset
  ) subquery;

  RETURN v_result;
END;
$$ LANGUAGE plpgsql;