/*
  # Fix Verification Restart on License Update with Profile Completion Check

  1. Requirements
    - Verification requests should ONLY be created when profile is 100% complete
    - When a verified provider updates licensing information:
      - Check if profile is still 100% complete
      - If yes: restart entire verification flow (regulator → admin)
      - If no: just update the profile without creating verification request
    - The entire workflow requires regulator approval AND admin final approval
    
  2. Changes
    - Update revert_verification_on_license_update to check profile completion
    - Only create new verification request if profile is 100% complete
    - Reset verification_status to 'pending' when license info changes
    - Mark old verification requests as 'superseded'
    
  3. Security
    - Maintains all existing RLS policies
    - Uses helper function to bypass RLS for system-generated requests
*/

-- Update the revert trigger to check profile completion
CREATE OR REPLACE FUNCTION revert_verification_on_license_update()
RETURNS TRIGGER AS $$
DECLARE
  v_regulator_id uuid;
BEGIN
  -- Only proceed if this is a healthcare provider with license changes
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

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update the auto-create trigger to use correct role and bypass RLS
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
     AND (TG_OP = 'INSERT' OR (OLD.profile_completion_percentage IS NULL OR OLD.profile_completion_percentage < 100)) THEN
    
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

    -- Only create if no existing pending/under_review request and we have a regulator
    IF v_existing_request IS NULL AND v_regulator_id IS NOT NULL THEN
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
          'entity_type', NEW.entity_type
        )
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add comments
COMMENT ON FUNCTION revert_verification_on_license_update IS 
  'Reverts verification status to pending when a verified healthcare provider updates their license information. Only creates new verification request if profile is 100% complete, ensuring the complete workflow (regulator → admin) is restarted.';

COMMENT ON FUNCTION auto_create_regulator_verification_request IS 
  'Automatically creates a verification request when a healthcare provider profile reaches 100% completion. Uses RLS-bypassing helper to ensure system-generated requests succeed.';