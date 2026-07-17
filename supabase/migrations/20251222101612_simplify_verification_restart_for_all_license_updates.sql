/*
  # Simplify Verification Restart for All License Updates

  1. Requirements
    - ANYTIME a healthcare provider updates license information, restart verification workflow
    - No status checking - ANY license update triggers restart
    - License fields that trigger restart:
      - license_number
      - registration_number
      - license_expiration_date
      - registration_date
    
  2. Changes
    - Simplify revert_verification_on_license_update to check ANY license field changes
    - Remove status-specific conditions
    - Always reset to 'pending' when license info changes
    - Only create new verification request if profile is 100% complete
    
  3. Workflow
    - Provider updates license → status resets to 'pending'
    - Old requests marked as 'superseded'
    - New request auto-created (if profile 100% complete)
    - Regulator reviews → approves
    - Admin gives final approval → status becomes 'verified'
*/

-- Simplified revert trigger that works for ALL license updates
CREATE OR REPLACE FUNCTION revert_verification_on_license_update()
RETURNS TRIGGER AS $$
DECLARE
  v_regulator_id uuid;
  v_license_changed boolean := false;
BEGIN
  -- Only proceed if this is a healthcare provider
  IF NEW.role = 'healthcare' THEN
    
    -- Check if ANY license-related field changed
    v_license_changed := (
      OLD.license_number IS DISTINCT FROM NEW.license_number
      OR OLD.registration_number IS DISTINCT FROM NEW.registration_number
      OR OLD.license_expiration_date IS DISTINCT FROM NEW.license_expiration_date
      OR OLD.registration_date IS DISTINCT FROM NEW.registration_date
    );
    
    -- If license info changed, restart verification workflow
    IF v_license_changed THEN
      
      -- ALWAYS revert verification status to pending when license info changes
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

      -- ONLY create a new verification request if profile is 100% complete
      IF NEW.profile_completion_percentage = 100 AND NEW.licensing_authority_id IS NOT NULL THEN
        -- Get the regulator_id from licensing_authorities
        SELECT regulator_profile_id INTO v_regulator_id
        FROM licensing_authorities
        WHERE id = NEW.licensing_authority_id;

        -- Create a new verification request if we have a regulator
        IF v_regulator_id IS NOT NULL THEN
          -- Use the helper function to bypass RLS
          PERFORM create_verification_request_internal(
            NEW.id,
            v_regulator_id,
            NEW.licensing_authority_id,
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
              'update_reason', 'License information updated - requires re-verification'
            )
          );
        END IF;
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update the trigger to watch for all license field changes
DROP TRIGGER IF EXISTS trigger_revert_verification_on_license_update ON profiles;
CREATE TRIGGER trigger_revert_verification_on_license_update
  BEFORE UPDATE OF license_number, registration_number, license_expiration_date, registration_date
  ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION revert_verification_on_license_update();

-- Add comment
COMMENT ON FUNCTION revert_verification_on_license_update IS 
  'Restarts verification workflow whenever a healthcare provider updates ANY license-related field (license_number, registration_number, license_expiration_date, registration_date). Resets status to pending, marks old requests as superseded, and creates new request if profile is 100% complete.';