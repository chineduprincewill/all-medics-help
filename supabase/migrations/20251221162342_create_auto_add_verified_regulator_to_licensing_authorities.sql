/*
  # Auto-Add Verified Regulators to Licensing Authorities
  
  1. Purpose
    - When a regulator profile is verified, automatically create/update their entry in licensing_authorities
    - This allows healthcare providers to see and select the verified regulatory body
    
  2. Implementation
    - Create function to handle profile verification status changes
    - Create trigger that fires on profile updates
    - Function will insert/update licensing_authorities record when regulator is verified
    
  3. Data Mapping
    - Profile first_name → Authority name
    - Profile acronym → Used in authority name if available
    - Profile country_id → Authority country_id
    - Profile specialization_id → Authority specialization_id
    - Profile website → Authority website
    - Profile id → Authority regulator_profile_id
*/

-- Function to automatically add verified regulator to licensing authorities
CREATE OR REPLACE FUNCTION auto_add_verified_regulator_to_licensing_authorities()
RETURNS TRIGGER AS $$
DECLARE
  v_country_name text;
  v_authority_name text;
BEGIN
  -- Only proceed if this is a regulator profile being verified
  IF NEW.role = 'regulator' AND NEW.verification_status = 'verified' AND 
     (OLD.verification_status IS NULL OR OLD.verification_status != 'verified') THEN
    
    -- Get country name for the authority record
    SELECT name INTO v_country_name
    FROM countries
    WHERE id = NEW.country_id;
    
    -- Build authority name (use acronym if available, otherwise use full name)
    IF NEW.acronym IS NOT NULL AND length(trim(NEW.acronym)) > 0 THEN
      v_authority_name := NEW.acronym || ' - ' || NEW.first_name;
    ELSE
      v_authority_name := NEW.first_name;
    END IF;
    
    -- Insert or update licensing authority
    INSERT INTO licensing_authorities (
      name,
      country,
      country_id,
      specialization_id,
      website,
      regulator_profile_id,
      is_verified,
      verified_at,
      created_at,
      updated_at
    ) VALUES (
      v_authority_name,
      COALESCE(v_country_name, 'Unknown'),
      NEW.country_id,
      NEW.specialization_id,
      NEW.website,
      NEW.id,
      true,
      now(),
      now(),
      now()
    )
    ON CONFLICT (regulator_profile_id) 
    WHERE regulator_profile_id IS NOT NULL
    DO UPDATE SET
      name = EXCLUDED.name,
      country = EXCLUDED.country,
      country_id = EXCLUDED.country_id,
      specialization_id = EXCLUDED.specialization_id,
      website = EXCLUDED.website,
      is_verified = true,
      verified_at = now(),
      updated_at = now();
    
    RAISE NOTICE 'Auto-added verified regulator % to licensing_authorities', NEW.id;
  END IF;
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail the profile update
    RAISE WARNING 'Error in auto_add_verified_regulator_to_licensing_authorities: % %', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for profile updates
DROP TRIGGER IF EXISTS trigger_auto_add_verified_regulator ON profiles;

CREATE TRIGGER trigger_auto_add_verified_regulator
  AFTER UPDATE ON profiles
  FOR EACH ROW
  WHEN (NEW.role = 'regulator' AND NEW.verification_status = 'verified')
  EXECUTE FUNCTION auto_add_verified_regulator_to_licensing_authorities();

-- Add unique constraint on regulator_profile_id to prevent duplicates
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'licensing_authorities_regulator_profile_id_key'
  ) THEN
    ALTER TABLE licensing_authorities 
    ADD CONSTRAINT licensing_authorities_regulator_profile_id_key 
    UNIQUE (regulator_profile_id);
  END IF;
END $$;

-- Comment for documentation
COMMENT ON FUNCTION auto_add_verified_regulator_to_licensing_authorities IS 
  'Automatically creates or updates licensing_authorities record when a regulator profile is verified. This allows healthcare providers to select verified regulatory bodies.';

COMMENT ON TRIGGER trigger_auto_add_verified_regulator ON profiles IS 
  'Fires when a regulator profile is verified to automatically add them to licensing_authorities table.';
