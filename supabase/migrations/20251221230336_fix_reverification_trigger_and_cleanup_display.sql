/*
  # Fix Re-verification Trigger and Clean Up Display

  1. Changes
    - Fix revert_verification_on_license_update trigger to use 'healthcare' role instead of 'healthcare_provider'
    - This was causing the trigger to never fire when verified healthcare providers updated their license info
    
  2. Impact
    - Now when a verified healthcare provider updates license_number or license_expiration_date:
      - Their verification status reverts to 'pending'
      - Old verification requests are marked as 'superseded'
      - A new verification request is automatically created
*/

-- Fix the function to use correct role value
CREATE OR REPLACE FUNCTION revert_verification_on_license_update()
RETURNS TRIGGER AS $$
DECLARE
  v_regulator_id uuid;
BEGIN
  -- Only proceed if this is a healthcare provider (role = 'healthcare', not 'healthcare_provider')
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

    -- Create a new verification request if we have a regulator
    IF v_regulator_id IS NOT NULL THEN
      INSERT INTO regulator_verification_requests (
        healthcare_provider_id,
        regulator_id,
        licensing_authority_id,
        status,
        submitted_at,
        provider_data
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
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the trigger to ensure it's using the updated function
DROP TRIGGER IF EXISTS trigger_revert_verification_on_license_update ON profiles;
CREATE TRIGGER trigger_revert_verification_on_license_update
  BEFORE UPDATE OF license_number, license_expiration_date
  ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION revert_verification_on_license_update();

-- Add comment
COMMENT ON FUNCTION revert_verification_on_license_update IS 
  'Reverts verification status to pending when a verified healthcare provider updates their license information. Marks old requests as superseded and creates a new verification request.';