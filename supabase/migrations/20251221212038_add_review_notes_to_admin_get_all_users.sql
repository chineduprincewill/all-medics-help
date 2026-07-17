/*
  # Add Review Notes to admin_get_all_users Function

  1. Changes
    - Add regulator_review_notes column to admin_get_all_users function output
    - Add regulator_reviewed_at column to show when review was completed
    - Fetch these from the latest regulator_verification_requests entry
    
  2. Notes
    - Allows admins to see regulator review notes directly in the user list
    - Especially important for rejected cases to understand why
*/

DROP FUNCTION IF EXISTS admin_get_all_users(TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER);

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
  continent_id UUID,
  country_id UUID,
  state_id UUID,
  region_id UUID,
  city_id UUID,
  district_id UUID,
  latitude NUMERIC,
  longitude NUMERIC,
  date_of_birth DATE,
  gender TEXT,
  licensing_authority_id UUID,
  specialization_id UUID,
  sub_specialty TEXT[],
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
  provider_categories TEXT[],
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
  licensing_authority_country TEXT,
  regulator_verification_status TEXT,
  regulator_review_notes TEXT,
  regulator_reviewed_at TIMESTAMPTZ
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
    COALESCE(
      (SELECT pn.phone_number 
       FROM phone_numbers pn 
       WHERE pn.profile_id = p.id AND pn.is_primary = true 
       LIMIT 1),
      (SELECT pn.phone_number 
       FROM phone_numbers pn 
       WHERE pn.profile_id = p.id 
       ORDER BY pn.created_at ASC 
       LIMIT 1)
    ) AS phone_number,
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
    la.country AS licensing_authority_country,
    COALESCE(
      (SELECT rvr.status 
       FROM regulator_verification_requests rvr 
       WHERE rvr.healthcare_provider_id = p.id 
       ORDER BY rvr.created_at DESC 
       LIMIT 1),
      'not_submitted'
    ) AS regulator_verification_status,
    (SELECT rvr.review_notes 
     FROM regulator_verification_requests rvr 
     WHERE rvr.healthcare_provider_id = p.id 
     ORDER BY rvr.created_at DESC 
     LIMIT 1) AS regulator_review_notes,
    (SELECT rvr.reviewed_at 
     FROM regulator_verification_requests rvr 
     WHERE rvr.healthcare_provider_id = p.id 
     ORDER BY rvr.created_at DESC 
     LIMIT 1) AS regulator_reviewed_at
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