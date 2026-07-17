/*
  # Fix Verification Triggers to Handle Rejected Status

  1. Changes
    - Update `revert_verification_on_license_update` to also handle 'rejected' status
    - Update `auto_create_regulator_verification_request` to create new requests for rejected providers
    - Mark 'rejected' requests as 'superseded' when creating new requests
    
  2. Security
    - No security changes
    
  3. Notes
    - Allows rejected healthcare providers to resubmit after updating their license info
    - Ensures new verification requests appear in regulator dashboard
*/

-- Update function to handle rejected status in license update trigger
CREATE OR REPLACE FUNCTION revert_verification_on_license_update()
RETURNS TRIGGER AS $$
DECLARE
  v_regulator_id uuid;
BEGIN
  -- Only proceed if this is a healthcare provider
  IF NEW.role = 'healthcare_provider' 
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

-- Update auto-create function to handle rejected providers
CREATE OR REPLACE FUNCTION auto_create_regulator_verification_request()
RETURNS TRIGGER AS $$
DECLARE
  v_regulator_id uuid;
  v_existing_request uuid;
BEGIN
  -- Only proceed if this is a healthcare provider with 100% completion
  IF NEW.role = 'healthcare_provider' 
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