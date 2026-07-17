/*
  # Update Regulator Verification Logic

  1. Changes
    - Update profile completion calculation to include regulator-specific fields
    - Add automatic verification for regulators when profile is 100% complete
    - Regulators do not require token-based verification
    
  2. Regulator Required Fields
    - Organization Name (full_name)
    - Acronym
    - Establishment Act Title
    - Establishment Act PDF URL
    - Specialization ID
    - Street Address
    - Location (city_id)
    - Official Email
    - Website
    - At least one phone number

  3. Security
    - Maintains existing RLS policies
    - Only affects regulator profile completion and verification
*/

-- Update profile completion calculation function
CREATE OR REPLACE FUNCTION calculate_profile_completion_percentage()
RETURNS TRIGGER AS $$
DECLARE
  v_total_fields integer := 0;
  v_completed_fields integer := 0;
  v_phone_count integer := 0;
BEGIN
  -- Customer role fields
  IF NEW.role = 'customer' THEN
    v_total_fields := 10;
    
    IF NEW.first_name IS NOT NULL AND length(trim(NEW.first_name)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.last_name IS NOT NULL AND length(trim(NEW.last_name)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.phone_number IS NOT NULL AND length(trim(NEW.phone_number)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.date_of_birth IS NOT NULL THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.gender IS NOT NULL THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.address IS NOT NULL AND length(trim(NEW.address)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.city_id IS NOT NULL THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.avatar_url IS NOT NULL AND length(trim(NEW.avatar_url)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.emergency_contact IS NOT NULL AND NEW.emergency_contact != '{}'::jsonb THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.terms_accepted = true THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
  
  -- Healthcare provider role fields
  ELSIF NEW.role = 'healthcare' THEN
    v_total_fields := 13;
    
    IF NEW.first_name IS NOT NULL AND length(trim(NEW.first_name)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.phone_number IS NOT NULL AND length(trim(NEW.phone_number)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.date_of_birth IS NOT NULL THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.gender IS NOT NULL THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.address IS NOT NULL AND length(trim(NEW.address)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.city_id IS NOT NULL THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.avatar_url IS NOT NULL AND length(trim(NEW.avatar_url)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.emergency_contact IS NOT NULL AND NEW.emergency_contact != '{}'::jsonb THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.terms_accepted = true THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.specialization_id IS NOT NULL THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.license_number IS NOT NULL AND length(trim(NEW.license_number)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.verification_status = 'verified' THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.bio IS NOT NULL AND length(trim(NEW.bio)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
  
  -- Regulator role fields
  ELSIF NEW.role = 'regulator' THEN
    v_total_fields := 11;
    
    -- Organization Name (stored in first_name for regulators)
    IF NEW.first_name IS NOT NULL AND length(trim(NEW.first_name)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    -- Acronym
    IF NEW.acronym IS NOT NULL AND length(trim(NEW.acronym)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    -- Establishment Act Title
    IF NEW.establishment_act_title IS NOT NULL AND length(trim(NEW.establishment_act_title)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    -- Establishment Act PDF URL
    IF NEW.establishment_act_pdf_url IS NOT NULL AND length(trim(NEW.establishment_act_pdf_url)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    -- Specialization
    IF NEW.specialization_id IS NOT NULL THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    -- Street Address
    IF NEW.street_address IS NOT NULL AND length(trim(NEW.street_address)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    -- Location (city)
    IF NEW.city_id IS NOT NULL THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    -- Official Email
    IF NEW.official_email IS NOT NULL AND length(trim(NEW.official_email)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    -- Website
    IF NEW.website IS NOT NULL AND length(trim(NEW.website)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    -- Terms Accepted
    IF NEW.terms_accepted = true THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    -- Check for at least one phone number
    SELECT COUNT(*) INTO v_phone_count
    FROM phone_numbers
    WHERE profile_id = NEW.id AND is_verified = true;
    
    IF v_phone_count > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
  END IF;
  
  -- Calculate percentage
  IF v_total_fields > 0 THEN
    NEW.profile_completion_percentage := (v_completed_fields * 100) / v_total_fields;
  ELSE
    NEW.profile_completion_percentage := 0;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create function to auto-verify regulators at 100% completion
CREATE OR REPLACE FUNCTION auto_verify_regulator()
RETURNS TRIGGER AS $$
BEGIN
  -- Only apply to regulators
  IF NEW.role = 'regulator' THEN
    -- If profile is 100% complete and not already verified, verify it
    IF NEW.profile_completion_percentage >= 100 AND NEW.verification_status != 'verified' THEN
      NEW.verification_status := 'verified';
      
      -- Log the auto-verification
      INSERT INTO audit_logs (
        action,
        entity_type,
        entity_id,
        user_id,
        user_role,
        details
      ) VALUES (
        'update',
        'profile_verification',
        NEW.id,
        NEW.id,
        'regulator',
        jsonb_build_object(
          'message', 'Auto-verified regulator profile at 100% completion',
          'completion_percentage', NEW.profile_completion_percentage,
          'verification_status', 'verified'
        )
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Apply the auto-verification trigger AFTER profile completion calculation
DROP TRIGGER IF EXISTS auto_verify_regulator_trigger ON profiles;
CREATE TRIGGER auto_verify_regulator_trigger
  BEFORE INSERT OR UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION auto_verify_regulator();

-- Update trigger order (completion calculation should run before auto-verification)
-- Drop and recreate triggers in correct order
DROP TRIGGER IF EXISTS update_profile_completion_percentage ON profiles;
DROP TRIGGER IF EXISTS auto_verify_regulator_trigger ON profiles;

-- First: Calculate profile completion
CREATE TRIGGER update_profile_completion_percentage
  BEFORE INSERT OR UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION calculate_profile_completion_percentage();

-- Second: Auto-verify regulator if 100% complete
CREATE TRIGGER auto_verify_regulator_trigger
  BEFORE INSERT OR UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION auto_verify_regulator();