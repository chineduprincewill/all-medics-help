/*
# Admin Location Scope System

## Purpose
Implements DHIS2-style geographic access control for admin users.
Super admins retain global access. All other admins are restricted
to the continents, countries, states, regions, or cities assigned to them.

## Changes
1. Add location scope columns to admin_users
2. Update admin_get_all_users to filter by scope
3. Update admin_get_users_count to filter by scope
4. Add admin_set_location_scope security-definer function (super_admin only)
5. Add get_admin_location_scope helper function
*/

-- ─── 1. Scope columns ──────────────────────────────────────────────────────

ALTER TABLE admin_users
  ADD COLUMN IF NOT EXISTS continent_ids uuid[] DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS country_ids   uuid[] DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS state_ids     uuid[] DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS region_ids    uuid[] DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS city_ids      uuid[] DEFAULT NULL;

-- ─── 2. Helper: get scope for the calling admin ───────────────────────────

CREATE OR REPLACE FUNCTION get_admin_location_scope()
RETURNS jsonb
LANGUAGE sql SECURITY DEFINER STABLE
SET search_path = public AS $$
  SELECT jsonb_build_object(
    'continent_ids', continent_ids,
    'country_ids',   country_ids,
    'state_ids',     state_ids,
    'region_ids',    region_ids,
    'city_ids',      city_ids,
    'is_global',     (
      continent_ids IS NULL AND country_ids IS NULL AND
      state_ids     IS NULL AND region_ids  IS NULL AND
      city_ids      IS NULL
    )
  )
  FROM admin_users
  WHERE id = auth.uid() AND is_active = true;
$$;

-- ─── 3. Set scope (super_admin only) ─────────────────────────────────────

CREATE OR REPLACE FUNCTION admin_set_location_scope(
  p_target_admin_id uuid,
  p_continent_ids   uuid[],
  p_country_ids     uuid[],
  p_state_ids       uuid[],
  p_region_ids      uuid[],
  p_city_ids        uuid[]
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM admin_users
    WHERE id = auth.uid() AND role = 'super_admin' AND is_active = true
  ) THEN
    RAISE EXCEPTION 'Only super admins can manage location scopes';
  END IF;

  -- Disallow setting scope on another super_admin
  IF EXISTS (
    SELECT 1 FROM admin_users
    WHERE id = p_target_admin_id AND role = 'super_admin'
  ) THEN
    RAISE EXCEPTION 'Cannot restrict the scope of a super admin';
  END IF;

  UPDATE admin_users SET
    continent_ids = p_continent_ids,
    country_ids   = p_country_ids,
    state_ids     = p_state_ids,
    region_ids    = p_region_ids,
    city_ids      = p_city_ids,
    updated_at    = now()
  WHERE id = p_target_admin_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Admin user not found';
  END IF;
END;
$$;

-- ─── 4. Update admin_get_all_users with scope params ─────────────────────

DROP FUNCTION IF EXISTS admin_get_all_users(TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER);
DROP FUNCTION IF EXISTS admin_get_all_users(TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER, uuid[], uuid[], uuid[], uuid[], uuid[]);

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
  licensing_authority_id UUID, specialization_id UUID, sub_specialty TEXT,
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
LANGUAGE plpgsql SECURITY DEFINER AS $$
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
    p.sub_specialty, p.name_tags, p.registration_date, p.registration_number,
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
  LEFT JOIN continents          cont    ON p.continent_id          = cont.id
  LEFT JOIN countries           country ON p.country_id            = country.id
  LEFT JOIN states              state   ON p.state_id              = state.id
  LEFT JOIN regions             region  ON p.region_id             = region.id
  LEFT JOIN cities              city    ON p.city_id               = city.id
  LEFT JOIN districts           district ON p.district_id          = district.id
  LEFT JOIN specializations     spec    ON p.specialization_id     = spec.id
  LEFT JOIN licensing_authorities la    ON p.licensing_authority_id = la.id
  WHERE
    (p_role         IS NULL OR p.role             = p_role)
    AND (p_status   IS NULL OR p.account_status   = p_status)
    AND (p_verification IS NULL OR p.verification_status = p_verification)
    AND (p_search IS NULL OR
         p.full_name    ILIKE '%' || p_search || '%' OR
         p.first_name   ILIKE '%' || p_search || '%' OR
         p.last_name    ILIKE '%' || p_search || '%' OR
         p.license_number ILIKE '%' || p_search || '%')
    -- Location scope filter: NULL arrays = no restriction (super_admin)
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

-- ─── 5. Update admin_get_users_count with scope params ────────────────────

CREATE OR REPLACE FUNCTION admin_get_users_count(
  p_role              TEXT    DEFAULT NULL,
  p_status            TEXT    DEFAULT NULL,
  p_verification      TEXT    DEFAULT NULL,
  p_search            TEXT    DEFAULT NULL,
  p_scope_continent_ids uuid[] DEFAULT NULL,
  p_scope_country_ids   uuid[] DEFAULT NULL,
  p_scope_state_ids     uuid[] DEFAULT NULL,
  p_scope_region_ids    uuid[] DEFAULT NULL,
  p_scope_city_ids      uuid[] DEFAULT NULL
)
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE v_count INTEGER;
BEGIN
  SELECT COUNT(*)::INTEGER INTO v_count
  FROM profiles p
  WHERE
    (p_role         IS NULL OR p.role             = p_role)
    AND (p_status   IS NULL OR p.account_status   = p_status)
    AND (p_verification IS NULL OR p.verification_status = p_verification)
    AND (p_search IS NULL OR
         p.full_name  ILIKE '%' || p_search || '%' OR
         p.first_name ILIKE '%' || p_search || '%' OR
         p.last_name  ILIKE '%' || p_search || '%' OR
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
    );
  RETURN v_count;
END;
$$;
