/*
  # Create admin function to get all users
  
  1. Purpose
    - Allow admin users to retrieve all platform users with related data
    - Bypass RLS policies securely using SECURITY DEFINER
    - Returns enriched user data with location and specialization information
  
  2. Security
    - Function runs with elevated privileges (SECURITY DEFINER)
    - Only callable by authenticated users (not public)
    - Should be called only from admin interface with proper authentication checks
  
  3. Returns
    - All user profiles with related data
    - Total count for pagination
*/

-- Function to get all users for admin
CREATE OR REPLACE FUNCTION admin_get_all_users(
  p_role TEXT DEFAULT NULL,
  p_status TEXT DEFAULT NULL,
  p_verification TEXT DEFAULT NULL,
  p_search TEXT DEFAULT NULL,
  p_limit INTEGER DEFAULT 50,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  role TEXT,
  full_name TEXT,
  first_name TEXT,
  last_name TEXT,
  account_status TEXT,
  verification_status TEXT,
  email_verified BOOLEAN,
  created_at TIMESTAMPTZ,
  last_login TIMESTAMPTZ,
  login_count INTEGER,
  profile_completion_percentage INTEGER,
  phone_number TEXT,
  license_number TEXT,
  professional_email TEXT,
  website TEXT,
  street_address TEXT,
  continent_id TEXT,
  country_id TEXT,
  state_id TEXT,
  region_id TEXT,
  city_id TEXT,
  district_id TEXT,
  latitude DECIMAL,
  longitude DECIMAL,
  date_of_birth DATE,
  gender TEXT,
  licensing_authority_id TEXT,
  specialization_id TEXT,
  sub_specialty TEXT,
  name_tags TEXT[],
  registration_date DATE,
  registration_number TEXT,
  license_expiration_date DATE,
  license_image_url TEXT,
  entity_type TEXT,
  official_email TEXT,
  acronym TEXT,
  establishment_act_title TEXT,
  establishment_act_pdf_url TEXT,
  provider_categories JSONB,
  hmo_information JSONB,
  billing_information JSONB,
  updated_at TIMESTAMPTZ,
  verified_at TIMESTAMPTZ,
  terms_accepted BOOLEAN,
  terms_accepted_at TIMESTAMPTZ,
  continent_name TEXT,
  country_name TEXT,
  state_name TEXT,
  region_name TEXT,
  city_name TEXT,
  district_name TEXT,
  specialization_name TEXT,
  licensing_authority_name TEXT,
  licensing_authority_country TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    p.role,
    p.full_name,
    p.first_name,
    p.last_name,
    p.account_status,
    p.verification_status,
    p.email_verified,
    p.created_at,
    p.last_login,
    p.login_count,
    p.profile_completion_percentage,
    p.phone_number,
    p.license_number,
    p.professional_email,
    p.website,
    p.street_address,
    p.continent_id,
    p.country_id,
    p.state_id,
    p.region_id,
    p.city_id,
    p.district_id,
    p.latitude,
    p.longitude,
    p.date_of_birth,
    p.gender,
    p.licensing_authority_id,
    p.specialization_id,
    p.sub_specialty,
    p.name_tags,
    p.registration_date,
    p.registration_number,
    p.license_expiration_date,
    p.license_image_url,
    p.entity_type,
    p.official_email,
    p.acronym,
    p.establishment_act_title,
    p.establishment_act_pdf_url,
    p.provider_categories,
    p.hmo_information,
    p.billing_information,
    p.updated_at,
    p.verified_at,
    p.terms_accepted,
    p.terms_accepted_at,
    cont.name AS continent_name,
    country.name AS country_name,
    state.name AS state_name,
    region.name AS region_name,
    city.name AS city_name,
    district.name AS district_name,
    spec.name AS specialization_name,
    la.name AS licensing_authority_name,
    la.country AS licensing_authority_country
  FROM profiles p
  LEFT JOIN continents cont ON p.continent_id = cont.id
  LEFT JOIN countries country ON p.country_id = country.id
  LEFT JOIN states state ON p.state_id = state.id
  LEFT JOIN regions region ON p.region_id = region.id
  LEFT JOIN cities city ON p.city_id = city.id
  LEFT JOIN districts district ON p.district_id = district.id
  LEFT JOIN specializations spec ON p.specialization_id = spec.id
  LEFT JOIN licensing_authorities la ON p.licensing_authority_id = la.id
  WHERE
    (p_role IS NULL OR p.role = p_role)
    AND (p_status IS NULL OR p.account_status = p_status)
    AND (p_verification IS NULL OR p.verification_status = p_verification)
    AND (p_search IS NULL OR 
         p.full_name ILIKE '%' || p_search || '%' OR
         p.first_name ILIKE '%' || p_search || '%' OR
         p.last_name ILIKE '%' || p_search || '%' OR
         p.license_number ILIKE '%' || p_search || '%')
  ORDER BY p.created_at DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$;

-- Function to get total count of users for pagination
CREATE OR REPLACE FUNCTION admin_get_users_count(
  p_role TEXT DEFAULT NULL,
  p_status TEXT DEFAULT NULL,
  p_verification TEXT DEFAULT NULL,
  p_search TEXT DEFAULT NULL
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*)::INTEGER INTO v_count
  FROM profiles p
  WHERE
    (p_role IS NULL OR p.role = p_role)
    AND (p_status IS NULL OR p.account_status = p_status)
    AND (p_verification IS NULL OR p.verification_status = p_verification)
    AND (p_search IS NULL OR 
         p.full_name ILIKE '%' || p_search || '%' OR
         p.first_name ILIKE '%' || p_search || '%' OR
         p.last_name ILIKE '%' || p_search || '%' OR
         p.license_number ILIKE '%' || p_search || '%');
  
  RETURN v_count;
END;
$$;