/*
  # Fix Profile Completion Calculation for Healthcare Institutions
  
  1. Problem
    - Healthcare institutions (entity_type = 'institution') are being evaluated with the same fields as individuals
    - Institutions don't have date_of_birth or gender
    - Profile completion percentage doesn't update properly for institutions
    
  2. Solution
    - Differentiate between individual healthcare providers and institutions
    - Institutions require: name, entity_type, specialization, license info, location, geocoordinates, emails, website
    - Individuals keep existing field requirements
    
  3. Changes
    - Update calculate_profile_completion_percentage() function
    - Institutions have different required fields than individuals
*/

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
  
  -- Healthcare provider role - INSTITUTION
  ELSIF NEW.role = 'healthcare' AND NEW.entity_type = 'institution' THEN
    v_total_fields := 12;
    
    -- Organization name (stored in first_name for institutions)
    IF NEW.first_name IS NOT NULL AND length(trim(NEW.first_name)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    -- Entity type must be set
    IF NEW.entity_type IS NOT NULL THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    -- Phone number
    IF NEW.phone_number IS NOT NULL AND length(trim(NEW.phone_number)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    -- Street address
    IF NEW.street_address IS NOT NULL AND length(trim(NEW.street_address)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    -- Location (city)
    IF NEW.city_id IS NOT NULL THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    -- Geocoordinates (REQUIRED for institutions)
    IF NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    -- Terms accepted
    IF NEW.terms_accepted = true THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    -- Specialization
    IF NEW.specialization_id IS NOT NULL THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    -- License number
    IF NEW.license_number IS NOT NULL AND length(trim(NEW.license_number)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    -- Professional email
    IF NEW.professional_email IS NOT NULL AND length(trim(NEW.professional_email)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    -- Website
    IF NEW.website IS NOT NULL AND length(trim(NEW.website)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    -- Bio/Description
    IF NEW.bio IS NOT NULL AND length(trim(NEW.bio)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
  
  -- Healthcare provider role - INDIVIDUAL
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

-- Comment for documentation
COMMENT ON FUNCTION calculate_profile_completion_percentage IS 
  'Calculates profile completion percentage based on role and entity type. Healthcare institutions have different required fields than individuals.';
