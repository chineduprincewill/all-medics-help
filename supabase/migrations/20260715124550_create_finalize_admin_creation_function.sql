
-- Finalize admin user creation after auth user is made by the edge function.
-- SECURITY DEFINER runs as postgres (superuser) so it bypasses RLS on all tables.
CREATE OR REPLACE FUNCTION finalize_admin_creation(
  p_new_user_id   uuid,
  p_email         text,
  p_role          text,
  p_permissions   text[]          DEFAULT '{}',
  p_first_name    text            DEFAULT NULL,
  p_last_name     text            DEFAULT NULL,
  p_continent_ids uuid[]          DEFAULT NULL,
  p_country_ids   uuid[]          DEFAULT NULL,
  p_state_ids     uuid[]          DEFAULT NULL,
  p_region_ids    uuid[]          DEFAULT NULL,
  p_city_ids      uuid[]          DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id       uuid := auth.uid();
  v_caller          admin_users%ROWTYPE;
  v_full_name       text;
  v_creator_name    text;
BEGIN
  /* ── Verify the caller is an active admin ─────────────────── */
  SELECT * INTO v_caller FROM admin_users WHERE id = v_caller_id;
  IF NOT FOUND OR NOT v_caller.is_active THEN
    RAISE EXCEPTION 'Not an authorized admin (id=%)', v_caller_id;
  END IF;

  IF p_role = 'super_admin' AND v_caller.role <> 'super_admin' THEN
    RAISE EXCEPTION 'Only super admins can create another super admin';
  END IF;

  /* ── Derive display strings ───────────────────────────────── */
  v_full_name := NULLIF(
    TRIM(COALESCE(p_first_name, '') || ' ' || COALESCE(p_last_name, '')), ''
  );
  IF v_full_name IS NULL THEN
    v_full_name := split_part(p_email, '@', 1);
  END IF;

  SELECT COALESCE(
           NULLIF(TRIM(COALESCE(full_name, CONCAT(first_name, ' ', last_name))), ''),
           email,
           'Unknown Admin'
         )
  INTO v_creator_name
  FROM profiles
  WHERE id = v_caller_id;

  IF v_creator_name IS NULL THEN
    SELECT COALESCE(email, 'Unknown Admin') INTO v_creator_name
    FROM admin_users WHERE id = v_caller_id;
  END IF;

  /* ── Update the new user's profile (row created by trigger) ─ */
  UPDATE profiles SET
    role       = 'admin',
    full_name  = v_full_name,
    first_name = p_first_name,
    last_name  = p_last_name,
    updated_at = now()
  WHERE id = p_new_user_id;

  /* ── Insert / upsert admin_users row ──────────────────────── */
  INSERT INTO admin_users (
    id, email, password_hash,
    role, permissions, is_active,
    created_at, updated_at,
    created_by, created_by_name,
    continent_ids, country_ids, state_ids, region_ids, city_ids
  ) VALUES (
    p_new_user_id, p_email, '',
    p_role, p_permissions, true,
    now(), now(),
    v_caller_id, v_creator_name,
    p_continent_ids, p_country_ids, p_state_ids, p_region_ids, p_city_ids
  )
  ON CONFLICT (id) DO UPDATE SET
    role           = EXCLUDED.role,
    permissions    = EXCLUDED.permissions,
    is_active      = true,
    updated_at     = now(),
    created_by     = EXCLUDED.created_by,
    created_by_name = EXCLUDED.created_by_name,
    continent_ids  = EXCLUDED.continent_ids,
    country_ids    = EXCLUDED.country_ids,
    state_ids      = EXCLUDED.state_ids,
    region_ids     = EXCLUDED.region_ids,
    city_ids       = EXCLUDED.city_ids;

  RETURN jsonb_build_object('success', true, 'adminId', p_new_user_id);
END;
$$;

-- Allow authenticated users to call this function (RLS inside the function
-- enforces that only active admins can actually proceed).
GRANT EXECUTE ON FUNCTION finalize_admin_creation TO authenticated;
