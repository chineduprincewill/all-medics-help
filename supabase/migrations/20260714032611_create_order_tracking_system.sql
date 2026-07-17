/*
# Order Tracking System - Status History, Fulfillment Tracking, Provider/Admin Oversight

## Overview
Adds comprehensive order tracking capabilities after order placement:
1. New fulfillment-focused order statuses with clear lifecycle
2. order_status_history table for timestamped status changes (turn-around time)
3. Provider RLS policies to see orders containing their products
4. RPC functions for status updates and admin oversight
5. Updated place_order to use new initial status and log to history

## New Statuses (replacing old ones)
- received: Order received by store (initial, replaces 'pending')
- confirmed: Provider confirmed the order
- processing: Order being prepared
- ready: Order ready for pickup/delivery
- awaiting_fulfillment: Awaiting pickup or delivery (replaces 'shipped')
- fulfilled: Picked up or delivered, final status (replaces 'delivered')
- cancelled: Order cancelled

Existing orders migrated: pending→received, shipped→awaiting_fulfillment, delivered→fulfilled

## New Tables
- order_status_history: Records every status change with who/when/role for turn-around-time calculation

## New Functions
- update_order_status(order_id, new_status, notes): Provider or admin updates status, logs to history
- admin_get_all_orders(status, search, order_id, limit, offset): Admin sees all orders with buyer/seller info and status timeline

## RLS Changes
- orders: New SELECT policy for providers to read orders containing their products
- order_status_history: SELECT policies for customers (own orders) and providers (orders with their products)
*/

-- ── 1. Migrate existing statuses ──────────────────────────────────
UPDATE orders SET status = 'received' WHERE status = 'pending';
UPDATE orders SET status = 'awaiting_fulfillment' WHERE status = 'shipped';
UPDATE orders SET status = 'fulfilled' WHERE status = 'delivered';

-- ── 2. Update status CHECK constraint ─────────────────────────────
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_status_check
  CHECK (status IN ('received','confirmed','processing','ready','awaiting_fulfillment','fulfilled','cancelled'));

-- ── 3. Create order_status_history table ──────────────────────────
CREATE TABLE IF NOT EXISTS order_status_history (
  id               uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id         uuid        NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status           text        NOT NULL,
  previous_status  text,
  changed_by       uuid        REFERENCES auth.users(id) ON DELETE SET NULL,
  changed_by_role  text        NOT NULL DEFAULT 'system'
                               CHECK (changed_by_role IN ('system','customer','provider','admin')),
  notes            text,
  created_at       timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE order_status_history ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_order_status_history_order_id ON order_status_history(order_id);
CREATE INDEX IF NOT EXISTS idx_order_status_history_created_at ON order_status_history(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);

-- ── 4. RLS policies for order_status_history ──────────────────────
DROP POLICY IF EXISTS "Customers read own order history" ON order_status_history;
CREATE POLICY "Customers read own order history"
ON order_status_history FOR SELECT TO authenticated
USING (
  EXISTS (SELECT 1 FROM orders WHERE id = order_status_history.order_id AND user_id = auth.uid())
);

DROP POLICY IF EXISTS "Providers read order history for their orders" ON order_status_history;
CREATE POLICY "Providers read order history for their orders"
ON order_status_history FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = order_status_history.order_id AND p.provider_id = auth.uid()
  )
);

-- ── 5. RLS policy: providers can read orders with their products ──
DROP POLICY IF EXISTS "Providers can read orders with their products" ON orders;
CREATE POLICY "Providers can read orders with their products"
ON orders FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = orders.id AND p.provider_id = auth.uid()
  )
);

-- ── 6. updated_at trigger on orders ───────────────────────────────
CREATE OR REPLACE FUNCTION update_orders_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_updated_at ON orders;
CREATE TRIGGER orders_updated_at BEFORE UPDATE ON orders
FOR EACH ROW EXECUTE FUNCTION update_orders_updated_at();

-- ── 7. Update place_order to use 'received' and log to history ────
CREATE OR REPLACE FUNCTION place_order(
  p_items                jsonb,
  p_shipping_name        text,
  p_shipping_email       text,
  p_shipping_phone       text    DEFAULT NULL,
  p_shipping_address     text    DEFAULT NULL,
  p_shipping_city        text    DEFAULT NULL,
  p_shipping_state       text    DEFAULT NULL,
  p_shipping_country     text    DEFAULT NULL,
  p_shipping_postal_code text    DEFAULT NULL,
  p_delivery_latitude    float8  DEFAULT NULL,
  p_delivery_longitude   float8  DEFAULT NULL,
  p_notes                text    DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_order_id     uuid;
  v_order_number text;
  v_subtotal     numeric(12,2) := 0;
  v_item         jsonb;
  v_product_id   uuid;
  v_qty          integer;
  v_price        numeric(12,2);
  v_currency     text;
  v_ship_mode    text;
  v_avail        integer;
  v_product_name text;
  v_product_img  text;
  v_item_sub     numeric(12,2);
  v_qty_after    integer;
BEGIN
  IF jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Cart is empty';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item->>'id')::uuid;
    v_qty        := (v_item->>'quantity')::integer;
    SELECT quantity INTO v_avail FROM product_inventory WHERE product_id = v_product_id;
    IF FOUND AND v_avail < v_qty THEN
      SELECT name INTO v_product_name FROM products WHERE id = v_product_id;
      RAISE EXCEPTION 'Insufficient stock for "%". Available: %, requested: %',
        COALESCE(v_product_name, v_product_id::text), v_avail, v_qty;
    END IF;
  END LOOP;

  v_order_number := 'ORD-' || TO_CHAR(now(), 'YYYY') || '-' || LPAD(nextval('order_number_seq')::text, 6, '0');

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_price    := (v_item->>'price')::numeric;
    v_qty      := (v_item->>'quantity')::integer;
    v_subtotal := v_subtotal + (v_price * v_qty);
  END LOOP;

  INSERT INTO orders (
    order_number, user_id, status, subtotal, total,
    shipping_name, shipping_email, shipping_phone,
    shipping_address, shipping_city, shipping_state, shipping_country, shipping_postal_code,
    delivery_latitude, delivery_longitude, notes
  ) VALUES (
    v_order_number, auth.uid(), 'received', v_subtotal, v_subtotal,
    p_shipping_name, p_shipping_email, p_shipping_phone,
    p_shipping_address, p_shipping_city, p_shipping_state, p_shipping_country, p_shipping_postal_code,
    p_delivery_latitude, p_delivery_longitude, p_notes
  ) RETURNING id INTO v_order_id;

  -- Log initial status to history
  INSERT INTO order_status_history (order_id, status, previous_status, changed_by, changed_by_role, notes)
  VALUES (v_order_id, 'received', NULL, auth.uid(), 'customer', 'Order placed');

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item->>'id')::uuid;
    v_qty        := (v_item->>'quantity')::integer;
    v_price      := (v_item->>'price')::numeric;
    v_currency   := COALESCE(v_item->>'currency', 'NGN');
    v_ship_mode  := COALESCE(v_item->>'shippingMode', 'pickup');
    v_item_sub   := v_price * v_qty;

    SELECT name, image_url INTO v_product_name, v_product_img FROM products WHERE id = v_product_id;

    INSERT INTO order_items (
      order_id, product_id, product_name, product_image, price, currency, quantity, shipping_mode, subtotal
    ) VALUES (
      v_order_id, v_product_id, COALESCE(v_product_name, v_item->>'name'),
      COALESCE(v_product_img, v_item->>'image_url'),
      v_price, v_currency, v_qty, v_ship_mode, v_item_sub
    );

    UPDATE product_inventory SET quantity = quantity - v_qty, updated_at = now()
    WHERE product_id = v_product_id RETURNING quantity INTO v_qty_after;

    IF FOUND THEN
      INSERT INTO product_inventory_history (product_id, change_qty, reason, notes, quantity_after, created_by)
      VALUES (v_product_id, -v_qty, 'sale', 'Order ' || v_order_number, v_qty_after, auth.uid());
    END IF;
  END LOOP;

  RETURN jsonb_build_object('order_id', v_order_id, 'order_number', v_order_number);
END;
$$;

GRANT EXECUTE ON FUNCTION place_order TO anon, authenticated;

-- ── 8. update_order_status function ───────────────────────────────
CREATE OR REPLACE FUNCTION update_order_status(
  p_order_id   uuid,
  p_new_status text,
  p_notes      text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_is_provider boolean := false;
  v_is_admin    boolean := false;
  v_old_status  text;
  v_role        text;
BEGIN
  SELECT EXISTS(
    SELECT 1 FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = p_order_id AND p.provider_id = auth.uid()
  ) INTO v_is_provider;

  SELECT EXISTS(
    SELECT 1 FROM admin_users WHERE id = auth.uid() AND is_active = true AND role IN ('admin','super_admin')
  ) INTO v_is_admin;

  IF NOT v_is_provider AND NOT v_is_admin THEN
    RAISE EXCEPTION 'You are not authorized to update this order';
  END IF;

  SELECT status INTO v_old_status FROM orders WHERE id = p_order_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF v_old_status IN ('fulfilled','cancelled') THEN
    RAISE EXCEPTION 'Cannot change status of a % order', v_old_status;
  END IF;

  IF v_is_admin THEN v_role := 'admin';
  ELSE v_role := 'provider';
  END IF;

  UPDATE orders SET status = p_new_status, updated_at = now() WHERE id = p_order_id;

  INSERT INTO order_status_history (order_id, status, previous_status, changed_by, changed_by_role, notes)
  VALUES (p_order_id, p_new_status, v_old_status, auth.uid(), v_role, p_notes);

  RETURN jsonb_build_object('success', true, 'order_id', p_order_id, 'old_status', v_old_status, 'new_status', p_new_status);
END;
$$;

GRANT EXECUTE ON FUNCTION update_order_status TO authenticated;

-- ── 9. admin_get_all_orders function ──────────────────────────────
CREATE OR REPLACE FUNCTION admin_get_all_orders(
  p_status   text DEFAULT NULL,
  p_search   text DEFAULT NULL,
  p_order_id uuid  DEFAULT NULL,
  p_limit    int   DEFAULT 200,
  p_offset   int   DEFAULT 0
) RETURNS TABLE (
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
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND is_active = true AND role IN ('admin','super_admin')) THEN
    RAISE EXCEPTION 'Unauthorized: admin access required';
  END IF;

  RETURN QUERY
  SELECT o.id, o.order_number, o.status, o.subtotal, o.total, o.user_id,
    o.shipping_name, o.shipping_email, o.shipping_phone,
    o.shipping_address, o.shipping_city, o.shipping_state, o.shipping_country, o.shipping_postal_code,
    o.notes, o.created_at, o.updated_at,
    COALESCE(
      (SELECT jsonb_agg(jsonb_build_object(
        'id', oi.id, 'product_id', oi.product_id, 'product_name', oi.product_name,
        'product_image', oi.product_image, 'price', oi.price, 'currency', oi.currency,
        'quantity', oi.quantity, 'shipping_mode', oi.shipping_mode, 'subtotal', oi.subtotal,
        'provider_id', p.provider_id, 'provider_name', pr.full_name, 'provider_email', u.email
      ))
      FROM order_items oi
      LEFT JOIN products p ON p.id = oi.product_id
      LEFT JOIN profiles pr ON pr.id = p.provider_id
      LEFT JOIN auth.users u ON u.id = p.provider_id
      WHERE oi.order_id = o.id),
      '[]'::jsonb
    ) AS items,
    COALESCE(
      (SELECT jsonb_agg(jsonb_build_object(
        'id', h.id, 'status', h.status, 'previous_status', h.previous_status,
        'changed_by', h.changed_by, 'changed_by_role', h.changed_by_role,
        'notes', h.notes, 'created_at', h.created_at
      ) ORDER BY h.created_at)
      FROM order_status_history h
      WHERE h.order_id = o.id),
      '[]'::jsonb
    ) AS status_history
  FROM orders o
  WHERE (p_status IS NULL OR o.status = p_status)
    AND (p_order_id IS NULL OR o.id = p_order_id)
    AND (p_search IS NULL OR
      o.order_number ILIKE '%' || p_search || '%' OR
      o.shipping_name ILIKE '%' || p_search || '%' OR
      o.shipping_email ILIKE '%' || p_search || '%'
    )
  ORDER BY o.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END;
$$;

GRANT EXECUTE ON FUNCTION admin_get_all_orders TO authenticated;

-- ── 10. Backfill status history for existing orders ───────────────
INSERT INTO order_status_history (order_id, status, previous_status, changed_by_role, notes, created_at)
SELECT id, status, NULL, 'system', 'Imported from existing data', created_at
FROM orders o
WHERE NOT EXISTS (SELECT 1 FROM order_status_history h WHERE h.order_id = o.id);
