/*
  # Auto-Add Verified Regulators to Licensing Authorities

  1. Changes
    - Create trigger to automatically create licensing_authorities record when regulator is verified
    - Updates existing licensing_authorities with regulator_profile_id when regulator verifies

  2. Notes
    - This ensures verified regulators automatically appear in the licensing authorities list
    - Healthcare providers can then select them during registration
*/

-- Function to auto-create licensing authority for verified regulator
CREATE OR REPLACE FUNCTION auto_add_regulator_to_licensing_authorities()
RETURNS TRIGGER AS $$
BEGIN
  -- Only proceed if this is a regulator being verified
  IF NEW.role = 'regulator' 
     AND NEW.verification_status = 'verified' 
     AND (OLD.verification_status IS NULL OR OLD.verification_status != 'verified') THEN
    
    -- Check if licensing authority already exists and update it
    IF EXISTS (
      SELECT 1 FROM licensing_authorities
      WHERE name = NEW.full_name
      OR (NEW.official_email IS NOT NULL AND official_email = NEW.official_email)
    ) THEN
      UPDATE licensing_authorities
      SET 
        regulator_profile_id = NEW.id,
        is_verified = true,
        verified_at = now(),
        updated_at = now()
      WHERE (name = NEW.full_name OR (NEW.official_email IS NOT NULL AND official_email = NEW.official_email))
      AND regulator_profile_id IS NULL;
    ELSE
      -- Create new licensing authority entry
      INSERT INTO licensing_authorities (
        name,
        country,
        country_id,
        specialization_id,
        website,
        regulator_profile_id,
        is_verified,
        verified_at
      ) VALUES (
        NEW.full_name,
        (SELECT name FROM countries WHERE id = NEW.country_id),
        NEW.country_id,
        NEW.specialization_id,
        NEW.website,
        NEW.id,
        true,
        now()
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
DROP TRIGGER IF EXISTS trigger_auto_add_regulator_to_licensing_authorities ON profiles;
CREATE TRIGGER trigger_auto_add_regulator_to_licensing_authorities
  AFTER INSERT OR UPDATE OF verification_status
  ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION auto_add_regulator_to_licensing_authorities();