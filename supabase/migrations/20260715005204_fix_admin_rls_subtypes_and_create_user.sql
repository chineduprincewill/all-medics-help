/*
# Fix admin system: is_super_admin(), sub_specialty type, create_admin_user

## Issues fixed
1. is_super_admin() was missing → RLS policy on admin_users threw "function not found" error
   on every client query, causing getAdminUsers() to always return [].
2. admin_get_all_users declared sub_specialty as TEXT, but profiles.sub_specialty is TEXT[].
   Any user with sub_specialty set caused the function to fail at runtime.
3. create_admin_user only created an admin_users record with no matching auth.users entry.
   Added p_auth_user_id parameter so the Edge Function can supply the auth UUID.
4. getPlatformMetrics fallback called 6-param admin_get_all_users which no longer exists.
*/

-- ─── 1. Create is_super_admin() (required by RLS policy) ─────────────────

CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM admin_users
    WHERE id = auth.uid()
      AND role = 'super_admin'
      AND is_active = true
  );
$$;

-- ─── 2. Update create_admin_user to accept an auth user UUID ─────────────
-- Drop old 4-param version to avoid overload ambiguity with PostgREST.

DROP FUNCTION IF EXISTS create_admin_user(text, text, text, text[]);

CREATE OR REPLACE FUNCTION create_admin_user(
  p_email         text,
  p_password      text,
  p_role          text,
  p_permissions   text[],
  p_auth_user_id  uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id uuid;
BEGIN
  -- Use the supplied auth UUID (from Supabase Auth) when provided,
  -- otherwise generate a random UUID (legacy / internal use).
  v_admin_id := COALESCE(p_auth_user_id, gen_random_uuid());

  INSERT INTO admin_users (
    id, email, password_hash, role, permissions, is_active, created_at, updated_at
  ) VALUES (
    v_admin_id,
    p_email,
    crypt(p_password, gen_salt('bf', 10)),
    p_role,
    p_permissions,
    true,
    now(),
    now()
  );

  RETURN v_admin_id;
END;
$$;

GRANT EXECUTE ON FUNCTION create_admin_user(text, text, text, text[], uuid) TO authenticated;

-- ─── 3. Fix admin_get_all_users: sub_specialty TEXT → TEXT[] ─────────────

DROP FUNCTION IF EXISTS admin_get_all_users(
  TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER,
  uuid[], uuid[], uuid[], uuid[], uuid[]
);

CREATE OR REPLACE FUNCTION admin_get_all_users(
  p_role              TEXT    DEFAULT NULL,
  p_status            TEXT    DEFAULT NULL,
  p_verification      TEXT    DEFAULT NULL,
  p_search            TEXT    DEFAULT NULL,
  p_limit             INTEGER DEFAULT 50,
  p_offset            INTEGER DEFAULT 0,
  p_scope_continent_ids uuid[] DEFAULT NULL,
  p_scope_country_ids   uuid[] DEFAULT NULL,
  p_scope_state_ids     uuid[] DEFAULT NULL,
  p_scope_region_ids    uuid[] DEFAULT NULL,
  p_scope_city_ids      uuid[] DEFAULT NULL
)
RETURNS TABLE (
  id UUID, role TEXT, full_name TEXT, first_name TEXT, last_name TEXT,
  account_status TEXT, verification_status TEXT, email_verified BOOLEAN,
  created_at TIMESTAMPTZ, last_login TIMESTAMPTZ, login_count INTEGER,
  profile_completion_percentage INTEGER, phone_number TEXT,
  license_number TEXT, professional_email TEXT, website TEXT,
  street_address TEXT, continent_id UUID, country_id UUID, state_id UUID,
  region_id UUID, city_id UUID, district_id UUID, latitude NUMERIC,
  longitude NUMERIC, date_of_birth DATE, gender TEXT,
  licensing_authority_id UUID, specialization_id UUID,
  sub_specialty TEXT[],          -- FIXED: was TEXT, now TEXT[]
  name_tags TEXT[], registration_date DATE, registration_number TEXT,
  license_expiration_date DATE, license_image_url TEXT, entity_type TEXT,
  official_email TEXT, acronym TEXT, establishment_act_title TEXT,
  establishment_act_pdf_url TEXT, provider_categories TEXT[],
  hmo_information JSONB, billing_information JSONB, updated_at TIMESTAMPTZ,
  verified_at TIMESTAMPTZ, terms_accepted BOOLEAN, terms_accepted_at TIMESTAMPTZ,
  continent_name TEXT, country_name TEXT, state_name TEXT, region_name TEXT,
  city_name TEXT, district_name TEXT, specialization_name TEXT,
  licensing_authority_name TEXT, licensing_authority_country TEXT
)
LANGUAGE plpgsql SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id, p.role, p.full_name, p.first_name, p.last_name,
    p.account_status, p.verification_status, p.email_verified,
    p.created_at, p.last_login, p.login_count,
    p.profile_completion_percentage, p.phone_number,
    p.license_number, p.professional_email, p.website,
    p.street_address, p.continent_id, p.country_id, p.state_id,
    p.region_id, p.city_id, p.district_id, p.latitude, p.longitude,
    p.date_of_birth, p.gender, p.licensing_authority_id, p.specialization_id,
    p.sub_specialty,    -- TEXT[] column
    p.name_tags, p.registration_date, p.registration_number,
    p.license_expiration_date, p.license_image_url, p.entity_type,
    p.official_email, p.acronym, p.establishment_act_title,
    p.establishment_act_pdf_url, p.provider_categories,
    p.hmo_information, p.billing_information, p.updated_at,
    p.verified_at, p.terms_accepted, p.terms_accepted_at,
    cont.name    AS continent_name,
    country.name AS country_name,
    state.name   AS state_name,
    region.name  AS region_name,
    city.name    AS city_name,
    district.name AS district_name,
    spec.name    AS specialization_name,
    la.name      AS licensing_authority_name,
    la.country   AS licensing_authority_country
  FROM profiles p
  LEFT JOIN continents           cont     ON p.continent_id          = cont.id
  LEFT JOIN countries            country  ON p.country_id            = country.id
  LEFT JOIN states               state    ON p.state_id              = state.id
  LEFT JOIN regions              region   ON p.region_id             = region.id
  LEFT JOIN cities               city     ON p.city_id               = city.id
  LEFT JOIN districts            district ON p.district_id           = district.id
  LEFT JOIN specializations      spec     ON p.specialization_id     = spec.id
  LEFT JOIN licensing_authorities la      ON p.licensing_authority_id = la.id
  WHERE
    (p_role        IS NULL OR p.role            = p_role)
    AND (p_status  IS NULL OR p.account_status  = p_status)
    AND (p_verification IS NULL OR p.verification_status = p_verification)
    AND (p_search IS NULL OR
         p.full_name    ILIKE '%' || p_search || '%' OR
         p.first_name   ILIKE '%' || p_search || '%' OR
         p.last_name    ILIKE '%' || p_search || '%' OR
         p.license_number ILIKE '%' || p_search || '%')
    AND (
      (p_scope_continent_ids IS NULL AND p_scope_country_ids IS NULL AND
       p_scope_state_ids     IS NULL AND p_scope_region_ids  IS NULL AND
       p_scope_city_ids      IS NULL)
      OR (
        (p_scope_continent_ids IS NOT NULL AND array_length(p_scope_continent_ids,1) > 0
          AND p.continent_id = ANY(p_scope_continent_ids))
        OR (p_scope_country_ids IS NOT NULL AND array_length(p_scope_country_ids,1) > 0
          AND p.country_id = ANY(p_scope_country_ids))
        OR (p_scope_state_ids IS NOT NULL AND array_length(p_scope_state_ids,1) > 0
          AND p.state_id = ANY(p_scope_state_ids))
        OR (p_scope_region_ids IS NOT NULL AND array_length(p_scope_region_ids,1) > 0
          AND p.region_id = ANY(p_scope_region_ids))
        OR (p_scope_city_ids IS NOT NULL AND array_length(p_scope_city_ids,1) > 0
          AND p.city_id = ANY(p_scope_city_ids))
      )
    )
  ORDER BY p.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END;
$$;
