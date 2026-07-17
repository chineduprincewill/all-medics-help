/*
# Fix admin_get_all_orders: ambiguous "id" column reference

## Problem
The RETURNS TABLE declares `id uuid` as an output column. Inside the function body,
the EXISTS check `WHERE id = auth.uid()` on admin_users is ambiguous — PostgreSQL
cannot tell whether `id` refers to the output column variable or admin_users.id.

## Fix
Use an explicit table alias `au` for admin_users in the EXISTS subquery so all
column references are fully qualified and unambiguous.

No schema changes — this is a pure function replacement.
*/

CREATE OR REPLACE FUNCTION public.admin_get_all_orders(
  p_status   text    DEFAULT NULL,
  p_search   text    DEFAULT NULL,
  p_order_id uuid    DEFAULT NULL,
  p_limit    integer DEFAULT 200,
  p_offset   integer DEFAULT 0
)
RETURNS TABLE(
  id uuid, order_number text, status text, subtotal numeric, total numeric,
  user_id uuid, shipping_name text, shipping_email text, shipping_phone text,
  shipping_address text, shipping_city text, shipping_state text,
  shipping_country text, shipping_postal_code text, notes text,
  created_at timestamptz, updated_at timestamptz,
  items jsonb, status_history jsonb
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Use alias 'au' to avoid ambiguity with the RETURNS TABLE column named 'id'
  IF NOT EXISTS (
    SELECT 1 FROM admin_users au
    WHERE au.id = auth.uid()
      AND au.is_active = true
      AND au.role IN ('admin', 'super_admin')
  ) THEN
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
        'provider_id',    p.provider_id,
        'provider_name',  pr.full_name,
        'provider_email', u.email
       ))
       FROM order_items oi
       LEFT JOIN products  p  ON p.id  = oi.product_id
       LEFT JOIN profiles  pr ON pr.id = p.provider_id
       LEFT JOIN auth.users u ON u.id  = p.provider_id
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
  WHERE (p_status   IS NULL OR o.status = p_status)
    AND (p_order_id IS NULL OR o.id     = p_order_id)
    AND (p_search   IS NULL OR
         o.order_number   ILIKE '%' || p_search || '%' OR
         o.shipping_name  ILIKE '%' || p_search || '%' OR
         o.shipping_email ILIKE '%' || p_search || '%')
  ORDER BY o.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END;
$$;
