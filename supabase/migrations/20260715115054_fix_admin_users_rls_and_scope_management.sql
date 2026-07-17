/*
# Fix admin_users access and scope-aware management

## Problems fixed

1. admin_users has RLS enabled but ZERO policies → all non-service-role queries
   return 0 rows. This causes the admin portal to show empty lists and makes
   the edge function "callerAdmin" lookup fail for non-super-admins.

2. No scoped admin visibility → scoped admins cannot see or manage admin
   accounts within their geographic scope.

3. No deactivation guard → any admin could deactivate any other account including
   super admins and their own account.
*/

-- ── 1. RLS policies ──────────────────────────────────────────────────────────

-- Super admins can do everything
DROP POLICY IF EXISTS "super_admins_manage_all"   ON admin_users;
DROP POLICY IF EXISTS "admin_view_own"             ON admin_users;

CREATE POLICY "super_admins_manage_all" ON admin_users
  FOR ALL TO authenticated
  USING (is_super_admin());

-- Every admin can always read their own row (needed for login flow)
CREATE POLICY "admin_view_own" ON admin_users
  FOR SELECT TO authenticated
  USING (auth.uid() = id);

-- ── 2. admin_get_admin_users_in_scope ────────────────────────────────────────
-- Returns all admin_users rows the calling admin is allowed to see.
-- Super admin → all rows.
-- Scoped admin → own row + admin rows whose scope is at a LOWER geographic
-- level and whose locations fall within the caller's assigned scope.

CREATE OR REPLACE FUNCTION admin_get_admin_users_in_scope()
RETURNS SETOF admin_users
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id  uuid := auth.uid();
  v_me  admin_users%ROWTYPE;
BEGIN
  SELECT * INTO v_me FROM admin_users WHERE id = v_id;
  IF NOT FOUND THEN RETURN; END IF;

  -- Super admin always sees everyone
  IF v_me.role = 'super_admin' THEN
    RETURN QUERY SELECT * FROM admin_users ORDER BY created_at DESC;
    RETURN;
  END IF;

  -- Scoped admin: own row + sub-scope admins
  RETURN QUERY
  WITH
  -- States the caller controls (directly or via countries/continents)
  caller_state_ids AS (
    SELECT s.id
    FROM states s
    WHERE
      (COALESCE(array_length(v_me.continent_ids, 1), 0) > 0 AND
       s.country_id IN (SELECT c.id FROM countries c WHERE c.continent_id = ANY(v_me.continent_ids)))
      OR
      (COALESCE(array_length(v_me.country_ids,   1), 0) > 0 AND s.country_id = ANY(v_me.country_ids))
      OR
      (COALESCE(array_length(v_me.state_ids,     1), 0) > 0 AND s.id         = ANY(v_me.state_ids))
  ),
  -- Regions within caller's states
  caller_region_ids AS (
    SELECT r.id FROM regions r
    WHERE r.state_id IN (SELECT id FROM caller_state_ids)
    UNION ALL
    SELECT r.id FROM regions r WHERE COALESCE(array_length(v_me.region_ids, 1), 0) > 0 AND r.id = ANY(v_me.region_ids)
  ),
  -- Cities within caller's states
  caller_city_ids AS (
    SELECT c.id FROM cities c
    WHERE c.state_id IN (SELECT id FROM caller_state_ids)
    UNION ALL
    SELECT c.id FROM cities c WHERE COALESCE(array_length(v_me.city_ids, 1), 0) > 0 AND c.id = ANY(v_me.city_ids)
  )
  SELECT a.* FROM admin_users a
  WHERE
    a.id = v_id   -- always include own row
    OR (
      a.role != 'super_admin'
      AND (
        -- Target scoped to countries within caller's continents
        (COALESCE(array_length(v_me.continent_ids, 1), 0) > 0
          AND COALESCE(array_length(a.country_ids, 1), 0) > 0
          AND EXISTS (SELECT 1 FROM countries c WHERE c.id = ANY(a.country_ids) AND c.continent_id = ANY(v_me.continent_ids)))
        -- Target scoped to states within caller's scope
        OR (COALESCE(array_length(a.state_ids, 1), 0) > 0
          AND EXISTS (SELECT 1 FROM unnest(a.state_ids) s(sid) WHERE s.sid IN (SELECT id FROM caller_state_ids)))
        -- Target scoped to regions within caller's scope
        OR (COALESCE(array_length(a.region_ids, 1), 0) > 0
          AND EXISTS (SELECT 1 FROM unnest(a.region_ids) r(rid) WHERE r.rid IN (SELECT id FROM caller_region_ids)))
        -- Target scoped to cities within caller's scope
        OR (COALESCE(array_length(a.city_ids, 1), 0) > 0
          AND EXISTS (SELECT 1 FROM unnest(a.city_ids) c(cid) WHERE c.cid IN (SELECT id FROM caller_city_ids)))
      )
    )
  ORDER BY a.created_at DESC;
END;
$$;

-- ── 3. admin_toggle_admin_active ─────────────────────────────────────────────
-- Allows an admin to activate/deactivate another admin within their scope.
-- Guards: cannot deactivate self; cannot deactivate super_admin unless caller
-- is also super_admin; target must be within caller's scope.

CREATE OR REPLACE FUNCTION admin_toggle_admin_active(
  p_target_id uuid,
  p_is_active  boolean
)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id uuid := auth.uid();
  v_target     admin_users%ROWTYPE;
  v_in_scope   boolean := false;
BEGIN
  -- Prevent self-deactivation
  IF p_target_id = v_caller_id THEN
    RAISE EXCEPTION 'You cannot deactivate your own account';
  END IF;

  SELECT * INTO v_target FROM admin_users WHERE id = p_target_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target admin not found';
  END IF;

  -- Super_admin accounts can only be toggled by super_admins
  IF v_target.role = 'super_admin' AND NOT is_super_admin() THEN
    RAISE EXCEPTION 'Only super admins can deactivate super admin accounts';
  END IF;

  -- Verify target is within caller's scope
  SELECT EXISTS (
    SELECT 1 FROM admin_get_admin_users_in_scope() a WHERE a.id = p_target_id
  ) INTO v_in_scope;

  IF NOT v_in_scope THEN
    RAISE EXCEPTION 'Target admin is not within your location scope';
  END IF;

  UPDATE admin_users
  SET is_active  = p_is_active,
      updated_at = now()
  WHERE id = p_target_id;

  RETURN true;
END;
$$;
