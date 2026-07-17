/*
  # Auto-Create Regulator Verification Request on Profile Completion

  1. Changes
    - Add trigger to automatically create a verification request when healthcare provider profile reaches 100% completion
    - Only creates request if:
      - Profile is 100% complete
      - User is healthcare provider
      - Has a licensing_authority_id
      - No pending/under_review request already exists
    - Captures provider data snapshot at submission time

  2. Notes
    - Trigger fires on INSERT and UPDATE of profiles table
    - Creates request linking provider to their regulator via licensing authority
*/

-- Function to auto-create verification request when profile is completed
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
     AND (OLD.profile_completion_percentage IS NULL OR OLD.profile_completion_percentage < 100) THEN
    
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

-- Create trigger
DROP TRIGGER IF EXISTS trigger_auto_create_verification_request ON profiles;
CREATE TRIGGER trigger_auto_create_verification_request
  AFTER INSERT OR UPDATE OF profile_completion_percentage, licensing_authority_id
  ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION auto_create_regulator_verification_request();