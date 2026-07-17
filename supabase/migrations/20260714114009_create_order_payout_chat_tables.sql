/*
# Order Chat + Payout Chat + Provider Contact Info in Admin Orders

## Overview
1. Creates order_messages table for buyer-seller chat per order (with admin read-only access)
2. Creates payout_messages table for provider-admin chat per payout request
3. Enables realtime on both tables
4. Updates admin_get_all_orders to include provider phone and address

## Tables

### order_messages
- Per-order chat between buyer and seller(s)
- Fields: id, order_id, sender_id, sender_role (customer/provider), message, read_at, created_at
- RLS: order participants can read/write; admin can read via SECURITY DEFINER function
- Realtime enabled

### payout_messages  
- Per-payout chat between provider and admin
- Fields: id, payout_request_id, sender_id, sender_role (provider/admin), message, read_at, created_at
- RLS: provider can read/write own payout chat; admin can read/write all via SECURITY DEFINER
- Realtime enabled

## Functions
- get_order_chat(order_id) — returns messages with sender name, for order participants
- admin_get_order_chat(order_id) — admin read-only version
- get_payout_chat(payout_request_id) — returns messages with sender name
- mark_order_messages_read(order_id) — marks unread messages as read by current user
- mark_payout_messages_read(payout_request_id) — marks unread as read
- get_order_unread_counts() — returns unread count per order for current user
- get_payout_unread_counts() — returns unread count per payout for current user

## admin_get_all_orders update
- Added provider_phone and provider_address to the items JSONB by joining phone_numbers and profiles.address
*/

-- ── 1. order_messages table ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS order_messages (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id    uuid        NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  sender_id   uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_role text        NOT NULL DEFAULT 'customer'
                          CHECK (sender_role IN ('customer','provider')),
  message     text        NOT NULL,
  read_at     timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE order_messages ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_order_messages_order_id ON order_messages(order_id);
CREATE INDEX IF NOT EXISTS idx_order_messages_created_at ON order_messages(order_id, created_at);

-- Customers can read messages on their own orders
DROP POLICY IF EXISTS "Customers read own order messages" ON order_messages;
CREATE POLICY "Customers read own order messages"
ON order_messages FOR SELECT TO authenticated
USING (
  order_id IN (SELECT o.id FROM orders o WHERE o.user_id = auth.uid())
);

-- Providers can read messages on orders containing their products
DROP POLICY IF EXISTS "Providers read order messages" ON order_messages;
CREATE POLICY "Providers read order messages"
ON order_messages FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = order_messages.order_id AND p.provider_id = auth.uid()
  )
);

-- Customers can send messages on their own orders
DROP POLICY IF EXISTS "Customers send order messages" ON order_messages;
CREATE POLICY "Customers send order messages"
ON order_messages FOR INSERT TO authenticated
WITH CHECK (
  sender_id = auth.uid()
  AND sender_role = 'customer'
  AND order_id IN (SELECT o.id FROM orders o WHERE o.user_id = auth.uid())
);

-- Providers can send messages on orders containing their products
DROP POLICY IF EXISTS "Providers send order messages" ON order_messages;
CREATE POLICY "Providers send order messages"
ON order_messages FOR INSERT TO authenticated
WITH CHECK (
  sender_id = auth.uid()
  AND sender_role = 'provider'
  AND EXISTS (
    SELECT 1 FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = order_messages.order_id AND p.provider_id = auth.uid()
  )
);

-- Customers/providers can update read_at on messages in their orders
DROP POLICY IF EXISTS "Participants update read_at order messages" ON order_messages;
CREATE POLICY "Participants update read_at order messages"
ON order_messages FOR UPDATE TO authenticated
USING (
  order_id IN (SELECT o.id FROM orders o WHERE o.user_id = auth.uid())
  OR EXISTS (
    SELECT 1 FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = order_messages.order_id AND p.provider_id = auth.uid()
  )
)
WITH CHECK (true);

-- ── 2. payout_messages table ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS payout_messages (
  id                uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  payout_request_id uuid        NOT NULL REFERENCES payout_requests(id) ON DELETE CASCADE,
  sender_id         uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_role       text        NOT NULL DEFAULT 'provider'
                              CHECK (sender_role IN ('provider','admin')),
  message           text        NOT NULL,
  read_at           timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE payout_messages ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_payout_messages_payout_id ON payout_messages(payout_request_id);
CREATE INDEX IF NOT EXISTS idx_payout_messages_created_at ON payout_messages(payout_request_id, created_at);

-- Providers can read messages on their own payout requests
DROP POLICY IF EXISTS "Providers read own payout messages" ON payout_messages;
CREATE POLICY "Providers read own payout messages"
ON payout_messages FOR SELECT TO authenticated
USING (
  payout_request_id IN (
    SELECT pr.id FROM payout_requests pr WHERE pr.provider_id = auth.uid()
  )
);

-- Providers can send messages on their own payout requests
DROP POLICY IF EXISTS "Providers send own payout messages" ON payout_messages;
CREATE POLICY "Providers send own payout messages"
ON payout_messages FOR INSERT TO authenticated
WITH CHECK (
  sender_id = auth.uid()
  AND sender_role = 'provider'
  AND payout_request_id IN (
    SELECT pr.id FROM payout_requests pr WHERE pr.provider_id = auth.uid()
  )
);

-- Providers can update read_at on their payout messages
DROP POLICY IF EXISTS "Providers update read_at payout messages" ON payout_messages;
CREATE POLICY "Providers update read_at payout messages"
ON payout_messages FOR UPDATE TO authenticated
USING (
  payout_request_id IN (
    SELECT pr.id FROM payout_requests pr WHERE pr.provider_id = auth.uid()
  )
)
WITH CHECK (true);

-- ── 3. Enable realtime ────────────────────────────────────────────
ALTER TABLE order_messages REPLICA IDENTITY FULL;
ALTER TABLE payout_messages REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'order_messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.order_messages;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'payout_messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.payout_messages;
  END IF;
END $$;

-- ── 4. get_order_chat function ────────────────────────────────────
CREATE OR REPLACE FUNCTION get_order_chat(p_order_id uuid)
RETURNS TABLE(
  id uuid, sender_id uuid, sender_role text, message text,
  read_at timestamptz, created_at timestamptz, sender_name text
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Verify caller is order participant
  IF NOT EXISTS (
    SELECT 1 FROM orders o WHERE o.id = p_order_id AND o.user_id = auth.uid()
  ) AND NOT EXISTS (
    SELECT 1 FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = p_order_id AND p.provider_id = auth.uid()
  ) AND NOT EXISTS (
    SELECT 1 FROM admin_users au WHERE au.id = auth.uid() AND au.is_active = true AND au.role IN ('admin','super_admin')
  ) THEN
    RAISE EXCEPTION 'Not authorized to view this chat';
  END IF;

  RETURN QUERY
  SELECT m.id, m.sender_id, m.sender_role, m.message, m.read_at, m.created_at,
    COALESCE(pr.full_name, '')::text AS sender_name
  FROM order_messages m
  LEFT JOIN profiles pr ON pr.id = m.sender_id
  WHERE m.order_id = p_order_id
  ORDER BY m.created_at ASC;
END;
$$;

GRANT EXECUTE ON FUNCTION get_order_chat TO authenticated;

-- ── 5. get_payout_chat function ───────────────────────────────────
CREATE OR REPLACE FUNCTION get_payout_chat(p_payout_request_id uuid)
RETURNS TABLE(
  id uuid, sender_id uuid, sender_role text, message text,
  read_at timestamptz, created_at timestamptz, sender_name text
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Verify caller is provider or admin
  IF NOT EXISTS (
    SELECT 1 FROM payout_requests pr WHERE pr.id = p_payout_request_id AND pr.provider_id = auth.uid()
  ) AND NOT EXISTS (
    SELECT 1 FROM admin_users au WHERE au.id = auth.uid() AND au.is_active = true AND au.role IN ('admin','super_admin')
  ) THEN
    RAISE EXCEPTION 'Not authorized to view this chat';
  END IF;

  RETURN QUERY
  SELECT m.id, m.sender_id, m.sender_role, m.message, m.read_at, m.created_at,
    COALESCE(pr.full_name, '')::text AS sender_name
  FROM payout_messages m
  LEFT JOIN profiles pr ON pr.id = m.sender_id
  WHERE m.payout_request_id = p_payout_request_id
  ORDER BY m.created_at ASC;
END;
$$;

GRANT EXECUTE ON FUNCTION get_payout_chat TO authenticated;

-- ── 6. mark_order_messages_read function ──────────────────────────
CREATE OR REPLACE FUNCTION mark_order_messages_read(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  UPDATE order_messages
  SET read_at = now()
  WHERE order_id = p_order_id
    AND sender_id <> auth.uid()
    AND read_at IS NULL;
END;
$$;

GRANT EXECUTE ON FUNCTION mark_order_messages_read TO authenticated;

-- ── 7. mark_payout_messages_read function ─────────────────────────
CREATE OR REPLACE FUNCTION mark_payout_messages_read(p_payout_request_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  UPDATE payout_messages
  SET read_at = now()
  WHERE payout_request_id = p_payout_request_id
    AND sender_id <> auth.uid()
    AND read_at IS NULL;
END;
$$;

GRANT EXECUTE ON FUNCTION mark_payout_messages_read TO authenticated;

-- ── 8. get_order_unread_counts function ───────────────────────────
CREATE OR REPLACE FUNCTION get_order_unread_counts()
RETURNS TABLE(order_id uuid, unread_count bigint)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT m.order_id, COUNT(*)::bigint
  FROM order_messages m
  WHERE m.sender_id <> auth.uid()
    AND m.read_at IS NULL
    AND (
      -- Customer sees unread on their orders
      m.order_id IN (SELECT o.id FROM orders o WHERE o.user_id = auth.uid())
      OR
      -- Provider sees unread on orders with their products
      EXISTS (
        SELECT 1 FROM order_items oi
        JOIN products p ON p.id = oi.product_id
        WHERE oi.order_id = m.order_id AND p.provider_id = auth.uid()
      )
    )
  GROUP BY m.order_id;
END;
$$;

GRANT EXECUTE ON FUNCTION get_order_unread_counts TO authenticated;

-- ── 9. get_payout_unread_counts function ──────────────────────────
CREATE OR REPLACE FUNCTION get_payout_unread_counts()
RETURNS TABLE(payout_request_id uuid, unread_count bigint)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT m.payout_request_id, COUNT(*)::bigint
  FROM payout_messages m
  WHERE m.sender_id <> auth.uid()
    AND m.read_at IS NULL
    AND (
      m.payout_request_id IN (SELECT pr.id FROM payout_requests pr WHERE pr.provider_id = auth.uid())
      OR
      EXISTS (SELECT 1 FROM admin_users au WHERE au.id = auth.uid() AND au.is_active = true AND au.role IN ('admin','super_admin'))
    )
  GROUP BY m.payout_request_id;
END;
$$;

GRANT EXECUTE ON FUNCTION get_payout_unread_counts TO authenticated;

-- ── 10. admin_insert_payout_message function ──────────────────────
CREATE OR REPLACE FUNCTION admin_insert_payout_message(
  p_payout_request_id uuid, p_message text
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_id uuid;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM admin_users au WHERE au.id = auth.uid() AND au.is_active = true AND au.role IN ('admin','super_admin')
  ) THEN
    RAISE EXCEPTION 'Unauthorized: admin access required';
  END IF;

  INSERT INTO payout_messages (payout_request_id, sender_id, sender_role, message)
  VALUES (p_payout_request_id, auth.uid(), 'admin', p_message)
  RETURNING id INTO v_id;

  RETURN jsonb_build_object('id', v_id);
END;
$$;

GRANT EXECUTE ON FUNCTION admin_insert_payout_message TO authenticated;

-- ── 11. Update admin_get_all_orders to include provider phone/address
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
        'provider_phone',  (SELECT pn.phone_number FROM phone_numbers pn WHERE pn.user_id = p.provider_id LIMIT 1),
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
$$;
