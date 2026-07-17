/*
  # Revert Verification Status on License Update

  1. Changes
    - Create trigger to revert healthcare provider verification status when license info changes
    - When license_number or license_expiration_date is updated, status reverts to 'pending'
    - Existing verification requests are marked as 'superseded'
    - New verification request is automatically created

  2. Security
    - Ensures license changes require re-verification by regulator and admin
    - Maintains data integrity and compliance

  3. Notes
    - Only applies to verified healthcare providers
    - License renewals or updates trigger full re-verification workflow
*/

-- Function to revert verification status when license is updated
CREATE OR REPLACE FUNCTION revert_verification_on_license_update()
RETURNS TRIGGER AS $$
DECLARE
  v_regulator_id uuid;
BEGIN
  -- Only proceed if this is a healthcare provider with verified status
  IF NEW.role = 'healthcare_provider' 
     AND OLD.verification_status IN ('verified', 'regulator_verified')
     AND (
       OLD.license_number IS DISTINCT FROM NEW.license_number
       OR OLD.license_expiration_date IS DISTINCT FROM NEW.license_expiration_date
     ) THEN
    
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
      AND status IN ('pending', 'under_review', 'approved');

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
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
DROP TRIGGER IF EXISTS trigger_revert_verification_on_license_update ON profiles;
CREATE TRIGGER trigger_revert_verification_on_license_update
  BEFORE UPDATE OF license_number, license_expiration_date
  ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION revert_verification_on_license_update();