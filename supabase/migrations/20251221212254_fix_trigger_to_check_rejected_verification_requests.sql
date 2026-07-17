/*
  # Fix Trigger to Check Rejected Verification Requests

  1. Changes
    - Update revert_verification_on_license_update trigger to check regulator_verification_requests status
    - Previously only checked profile.verification_status which doesn't reflect rejection
    - Now checks if there's a rejected verification request and creates new one on license update
    
  2. Notes
    - When regulator rejects, the regulator_verification_requests.status becomes 'rejected'
    - But profile.verification_status stays 'pending'
    - Trigger must check the verification request status, not profile status
*/

CREATE OR REPLACE FUNCTION revert_verification_on_license_update()
RETURNS TRIGGER AS $$
DECLARE
  v_regulator_id uuid;
  v_has_rejected_request boolean;
BEGIN
  -- Only proceed if this is a healthcare provider
  IF NEW.role = 'healthcare' THEN
    
    -- Check if there's a rejected verification request
    SELECT EXISTS (
      SELECT 1 
      FROM regulator_verification_requests 
      WHERE healthcare_provider_id = NEW.id 
      AND status = 'rejected'
      ORDER BY created_at DESC
      LIMIT 1
    ) INTO v_has_rejected_request;
    
    -- Handle verified/regulator_verified providers updating license
    IF OLD.verification_status IN ('verified', 'regulator_verified')
       AND (OLD.license_number IS DISTINCT FROM NEW.license_number
            OR OLD.license_expiration_date IS DISTINCT FROM NEW.license_expiration_date) THEN
      
      -- Revert verification status to pending
      NEW.verification_status := 'pending';
      NEW.verified_at := NULL;

      -- Mark all existing verification requests as superseded
      UPDATE regulator_verification_requests
      SET 
        status = 'superseded',
        review_notes = 'License information was updated, new verification required',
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
            'update_reason', 'License information updated'
          )
        );
      END IF;
    
    -- Handle providers with rejected verification requests updating license
    ELSIF v_has_rejected_request 
       AND (OLD.license_number IS DISTINCT FROM NEW.license_number
            OR OLD.license_expiration_date IS DISTINCT FROM NEW.license_expiration_date
            OR OLD.registration_number IS DISTINCT FROM NEW.registration_number) THEN
      
      -- Mark all existing verification requests as superseded
      UPDATE regulator_verification_requests
      SET 
        status = 'superseded',
        review_notes = 'Provider updated license information and resubmitted for verification',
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
            'update_reason', 'Resubmission after rejection with updated license information'
          )
        );
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;