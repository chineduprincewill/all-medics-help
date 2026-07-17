/*
# Fix admin_get_users_count overloading ambiguity

The old 4-parameter version must be dropped so PostgREST has only one
function to call, eliminating the ambiguity error that caused getUsers
to return empty results for all admins.
*/

DROP FUNCTION IF EXISTS admin_get_users_count(
  TEXT, TEXT, TEXT, TEXT
);

-- Ensure the 9-param version exists and is authoritative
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
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE v_count INTEGER;
BEGIN
  SELECT COUNT(*)::INTEGER INTO v_count
  FROM profiles p
  WHERE
    (p_role         IS NULL OR p.role             = p_role)
    AND (p_status   IS NULL OR p.account_status   = p_status)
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
    );
  RETURN v_count;
END;
$$;
