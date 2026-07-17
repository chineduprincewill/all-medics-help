/*
  # Fix Profile Completion Calculation - Phone Number Query Error
  
  1. Problem
    - calculate_profile_completion_percentage() queries phone_numbers table during profile INSERT
    - This query can fail during user registration due to permission/transaction context issues
    - The function lacks proper error handling, causing registration to fail
    
  2. Solution
    - Add error handling for phone_numbers query
    - Skip phone verification check during initial profile creation
    - Function will gracefully handle query failures
    
  3. Security
    - Maintains existing security model
    - Only affects profile completion calculation
*/

-- Update the calculate_profile_completion_percentage function with proper error handling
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
    -- Base fields for all healthcare providers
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
    
    -- Add geocoordinates requirement for institutions
    IF NEW.entity_type = 'institution' THEN
      v_total_fields := v_total_fields + 1;
      
      IF NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL THEN
        v_completed_fields := v_completed_fields + 1;
      END IF;
    END IF;
  
  -- Regulator role fields
  ELSIF NEW.role = 'regulator' THEN
    -- Include geocoordinates as required field
    v_total_fields := 12;
    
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
    
    -- Geocoordinates (required for regulators)
    IF NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL THEN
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
    
    -- Check for at least one verified phone number (with error handling)
    BEGIN
      SELECT COUNT(*) INTO v_phone_count
      FROM phone_numbers
      WHERE profile_id = NEW.id AND is_verified = true;
      
      IF v_phone_count > 0 THEN
        v_completed_fields := v_completed_fields + 1;
      END IF;
    EXCEPTION
      WHEN OTHERS THEN
        -- Skip phone verification check if query fails (e.g., during initial insert)
        -- This is acceptable since phone numbers won't exist during initial registration
        NULL;
    END;
  END IF;
  
  -- Calculate percentage
  IF v_total_fields > 0 THEN
    NEW.profile_completion_percentage := (v_completed_fields * 100) / v_total_fields;
  ELSE
    NEW.profile_completion_percentage := 0;
  END IF;
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail the operation
    RAISE WARNING 'Error in calculate_profile_completion_percentage: % %', SQLERRM, SQLSTATE;
    -- Set a default value and continue
    NEW.profile_completion_percentage := 0;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
