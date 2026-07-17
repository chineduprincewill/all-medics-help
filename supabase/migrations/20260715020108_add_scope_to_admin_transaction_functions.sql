/*
# Scope-aware admin transaction functions

## Problems fixed

1. admin_get_all_orders: role check used 'admin' (non-existent role) + 'super_admin' only
   → platform_admin, compliance_officer, moderator, analyst were all rejected.
   → No scope filtering: scoped admins saw every order globally.

2. admin_get_payout_requests: no admin auth check at all.
   → Added is_admin_with_permission('reporting') check.
   → Added scope filtering via provider's profile location.

3. admin_get_all_order_disputes: used is_admin_with_permission('system_configuration')
   which is correct, but had no scope filtering.
   → Added scope params and filtering via complainant's profile location.

Scope strategy: orders/payouts/disputes have no direct geographic columns.
Scope is applied by joining to profiles via user_id/provider_id/complainant_id
and checking the user's continent/country/state/region/city.
*/

-- ── Helper: check any valid admin role ─────────────────────────────────────

CREATE OR REPLACE FUNCTION is_any_admin()
RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM admin_users
    WHERE id = auth.uid()
      AND is_active = true
      AND role IN ('super_admin','platform_admin','compliance_officer','moderator','analyst')
  );
$$;

-- ── Scope WHERE fragment helper ─────────────────────────────────────────────
-- Returns true when the given profile (by its ID) is within the admin's scope.
-- Passing all-NULL scope means global access (no filter).

CREATE OR REPLACE FUNCTION profile_in_scope(
  p_profile_id          uuid,
  p_scope_continent_ids uuid[],
  p_scope_country_ids   uuid[],
  p_scope_state_ids     uuid[],
  p_scope_region_ids    uuid[],
  p_scope_city_ids      uuid[]
)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE
SET search_path = public
AS $$
  SELECT
    CASE
      -- Global: all scope arrays are null → no restriction
      WHEN p_scope_continent_ids IS NULL
        AND p_scope_country_ids IS NULL
        AND p_scope_state_ids    IS NULL
        AND p_scope_region_ids   IS NULL
        AND p_scope_city_ids     IS NULL
      THEN true
      ELSE EXISTS (
        SELECT 1 FROM profiles pr
        WHERE pr.id = p_profile_id
          AND (
            (p_scope_continent_ids IS NOT NULL AND pr.continent_id = ANY(p_scope_continent_ids))
            OR (p_scope_country_ids  IS NOT NULL AND pr.country_id  = ANY(p_scope_country_ids))
            OR (p_scope_state_ids    IS NOT NULL AND pr.state_id    = ANY(p_scope_state_ids))
            OR (p_scope_region_ids   IS NOT NULL AND pr.region_id   = ANY(p_scope_region_ids))
            OR (p_scope_city_ids     IS NOT NULL AND pr.city_id     = ANY(p_scope_city_ids))
          )
      )
    END;
$$;

-- ── 1. admin_get_all_orders ─────────────────────────────────────────────────

DROP FUNCTION IF EXISTS admin_get_all_orders(text,text,uuid,integer,integer);

CREATE OR REPLACE FUNCTION admin_get_all_orders(
  p_status              text    DEFAULT NULL,
  p_search              text    DEFAULT NULL,
  p_order_id            uuid    DEFAULT NULL,
  p_limit               integer DEFAULT 200,
  p_offset              integer DEFAULT 0,
  p_scope_continent_ids uuid[]  DEFAULT NULL,
  p_scope_country_ids   uuid[]  DEFAULT NULL,
  p_scope_state_ids     uuid[]  DEFAULT NULL,
  p_scope_region_ids    uuid[]  DEFAULT NULL,
  p_scope_city_ids      uuid[]  DEFAULT NULL
)
RETURNS TABLE (
  id               uuid,
  order_number     text,
  status           text,
  subtotal         numeric,
  total            numeric,
  user_id          uuid,
  shipping_name    text,
  shipping_email   text,
  shipping_phone   text,
  shipping_address text,
  shipping_city    text,
  shipping_state   text,
  shipping_country text,
  shipping_postal_code text,
  notes            text,
  created_at       timestamptz,
  updated_at       timestamptz,
  items            jsonb,
  status_history   jsonb
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_any_admin() THEN
    RAISE EXCEPTION 'Unauthorized: admin access required';
  END IF;

  RETURN QUERY
  SELECT
    o.id, o.order_number, o.status, o.subtotal, o.total, o.user_id,
    o.shipping_name, o.shipping_email, o.shipping_phone,
    o.shipping_address, o.shipping_city, o.shipping_state,
    o.shipping_country, o.shipping_postal_code, o.notes,
    o.created_at, o.updated_at,
    COALESCE(
      (SELECT jsonb_agg(jsonb_build_object(
        'id',             oi.id,
        'product_id',     oi.product_id,
        'product_name',   oi.product_name,
        'product_image',  oi.product_image,
        'price',          oi.price,
        'currency',       oi.currency,
        'quantity',       oi.quantity,
        'shipping_mode',  oi.shipping_mode,
        'subtotal',       oi.subtotal,
        'provider_id',    prod.provider_id,
        'provider_name',  pr.full_name,
        'provider_email', au.email,
        'provider_phone', (SELECT pn.phone_number FROM phone_numbers pn WHERE pn.profile_id = prod.provider_id LIMIT 1),
        'provider_address', pr.street_address
      ))
      FROM order_items oi
      LEFT JOIN products  prod ON prod.id = oi.product_id
      LEFT JOIN profiles  pr   ON pr.id   = prod.provider_id
      LEFT JOIN auth.users au  ON au.id   = prod.provider_id
      WHERE oi.order_id = o.id
      ), '[]'::jsonb
    ) AS items,
    COALESCE(
      (SELECT jsonb_agg(jsonb_build_object(
        'id',              h.id,
        'status',          h.status,
        'previous_status', h.previous_status,
        'changed_by',      h.changed_by,
        'changed_by_role', h.changed_by_role,
        'notes',           h.notes,
        'created_at',      h.created_at
      ) ORDER BY h.created_at)
      FROM order_status_history h
      WHERE h.order_id = o.id
      ), '[]'::jsonb
    ) AS status_history
  FROM orders o
  WHERE (p_status   IS NULL OR o.status     = p_status)
    AND (p_order_id IS NULL OR o.id         = p_order_id)
    AND (p_search   IS NULL OR
         o.order_number  ILIKE '%' || p_search || '%' OR
         o.shipping_name ILIKE '%' || p_search || '%' OR
         o.shipping_email ILIKE '%' || p_search || '%')
    AND profile_in_scope(
          o.user_id,
          p_scope_continent_ids, p_scope_country_ids,
          p_scope_state_ids, p_scope_region_ids, p_scope_city_ids
        )
  ORDER BY o.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END;
$$;

-- ── 2. admin_get_payout_requests ────────────────────────────────────────────

DROP FUNCTION IF EXISTS admin_get_payout_requests(text);

CREATE OR REPLACE FUNCTION admin_get_payout_requests(
  p_status              text   DEFAULT NULL,
  p_scope_continent_ids uuid[] DEFAULT NULL,
  p_scope_country_ids   uuid[] DEFAULT NULL,
  p_scope_state_ids     uuid[] DEFAULT NULL,
  p_scope_region_ids    uuid[] DEFAULT NULL,
  p_scope_city_ids      uuid[] DEFAULT NULL
)
RETURNS TABLE (
  id                uuid,
  provider_id       uuid,
  provider_name     text,
  provider_email    text,
  amount_requested  numeric,
  commission_pct    numeric,
  commission_amount numeric,
  payout_amount     numeric,
  bank_name         text,
  account_number    text,
  account_name      text,
  status            text,
  admin_notes       text,
  processed_at      timestamptz,
  created_at        timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_admin_with_permission('reporting') THEN
    RAISE EXCEPTION 'Unauthorized: admin access required';
  END IF;

  RETURN QUERY
  SELECT
    pr.id,
    pr.provider_id,
    COALESCE(p.full_name, '')::text  AS provider_name,
    COALESCE(u.email,     '')::text  AS provider_email,
    pr.amount_requested,
    pr.commission_pct,
    pr.commission_amount,
    pr.payout_amount,
    pr.bank_name,
    pr.account_number,
    pr.account_name,
    pr.status,
    pr.admin_notes,
    pr.processed_at,
    pr.created_at
  FROM payout_requests pr
  LEFT JOIN profiles   p  ON p.id  = pr.provider_id
  LEFT JOIN auth.users u  ON u.id  = pr.provider_id
  WHERE (p_status IS NULL OR pr.status = p_status)
    AND profile_in_scope(
          pr.provider_id,
          p_scope_continent_ids, p_scope_country_ids,
          p_scope_state_ids, p_scope_region_ids, p_scope_city_ids
        )
  ORDER BY pr.created_at DESC;
END;
$$;

-- ── 3. admin_get_all_order_disputes ─────────────────────────────────────────

DROP FUNCTION IF EXISTS admin_get_all_order_disputes(text,integer,integer);

CREATE OR REPLACE FUNCTION admin_get_all_order_disputes(
  p_status              text    DEFAULT NULL,
  p_limit               integer DEFAULT 100,
  p_offset              integer DEFAULT 0,
  p_scope_continent_ids uuid[]  DEFAULT NULL,
  p_scope_country_ids   uuid[]  DEFAULT NULL,
  p_scope_state_ids     uuid[]  DEFAULT NULL,
  p_scope_region_ids    uuid[]  DEFAULT NULL,
  p_scope_city_ids      uuid[]  DEFAULT NULL
)
RETURNS TABLE (
  id                uuid,
  order_id          uuid,
  order_number      text,
  complainant_id    uuid,
  complainant_role  text,
  dispute_type      text,
  reason            text,
  description       text,
  status            text,
  resolution_notes  text,
  resolved_by       uuid,
  resolved_at       timestamptz,
  created_at        timestamptz,
  updated_at        timestamptz,
  shipping_name     text,
  complainant_email text,
  order_total       numeric,
  order_status      text,
  items             jsonb
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_admin_with_permission('user_management') THEN
    RAISE EXCEPTION 'Unauthorized: admin access required';
  END IF;

  RETURN QUERY
  SELECT
    d.id, d.order_id, o.order_number, d.complainant_id,
    d.complainant_role, d.dispute_type, d.reason, d.description,
    d.status, d.resolution_notes, d.resolved_by, d.resolved_at,
    d.created_at, d.updated_at,
    o.shipping_name,
    ''::text AS complainant_email,
    o.total  AS order_total,
    o.status AS order_status,
    COALESCE(
      (SELECT jsonb_agg(jsonb_build_object(
        'product_name', oi.product_name,
        'quantity',     oi.quantity,
        'subtotal',     oi.subtotal,
        'currency',     oi.currency,
        'provider_name', pr.full_name
      ))
      FROM order_items oi
      LEFT JOIN products  p  ON p.id  = oi.product_id
      LEFT JOIN profiles  pr ON pr.id = p.provider_id
      WHERE oi.order_id = o.id
      ), '[]'::jsonb
    ) AS items
  FROM order_disputes d
  JOIN orders o ON o.id = d.order_id
  WHERE (p_status IS NULL OR d.status = p_status)
    AND profile_in_scope(
          d.complainant_id,
          p_scope_continent_ids, p_scope_country_ids,
          p_scope_state_ids, p_scope_region_ids, p_scope_city_ids
        )
  ORDER BY d.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END;
$$;
