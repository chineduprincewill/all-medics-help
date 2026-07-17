CREATE OR REPLACE FUNCTION public.admin_get_all_orders(
  p_status text DEFAULT NULL,
  p_search text DEFAULT NULL,
  p_order_id uuid DEFAULT NULL,
  p_limit integer DEFAULT 200,
  p_offset integer DEFAULT 0
)
RETURNS TABLE(
  id uuid,
  order_number text,
  status text,
  subtotal numeric,
  total numeric,
  user_id uuid,
  shipping_name text,
  shipping_email text,
  shipping_phone text,
  shipping_address text,
  shipping_city text,
  shipping_state text,
  shipping_country text,
  shipping_postal_code text,
  notes text,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  items jsonb,
  status_history jsonb
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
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
        'id',              oi.id,
        'product_id',      oi.product_id,
        'product_name',    oi.product_name,
        'product_image',   oi.product_image,
        'price',           oi.price,
        'currency',        oi.currency,
        'quantity',        oi.quantity,
        'shipping_mode',   oi.shipping_mode,
        'subtotal',        oi.subtotal,
        'provider_id',     p.provider_id,
        'provider_name',   pr.full_name,
        'provider_email',  u.email,
        'provider_phone',  (SELECT pn.phone_number FROM phone_numbers pn WHERE pn.profile_id = p.provider_id LIMIT 1),
        'provider_address', pr.address
      ))
      FROM order_items oi
      LEFT JOIN products   p  ON p.id  = oi.product_id
      LEFT JOIN profiles   pr ON pr.id = p.provider_id
      LEFT JOIN auth.users u  ON u.id  = p.provider_id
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
$function$;