/*
# Fix platform_settings RLS + Add Order Dispute System + Product Sales Count

## Overview
1. Fixes "Failed to update commission rate" by adding admin INSERT/UPDATE policies on platform_settings
2. Creates order_disputes table for order dispute/escalation system (similar to regulatory_complaints for services)
3. Adds get_product_sales_count RPC for "number sold" display
4. Adds provider earnings date filter support via get_provider_earnings_by_date RPC

## Changes

### 1. platform_settings RLS Fix
- Adds INSERT and UPDATE policies for admin users (verified via is_admin_with_permission)
- This fixes the 403 error when admin tries to upsert commission rate

### 2. order_disputes table (NEW)
- id, order_id, complainant_id, complainant_role, dispute_type, reason, description
- status: open, under_review, resolved, dismissed
- resolution_notes, resolved_by, resolved_at
- RLS: customers can create/read own disputes; providers can read disputes on their orders; admin can read all

### 3. get_product_sales_count(product_id) function
- Returns total quantity sold for a specific product (non-cancelled orders)

### 4. get_provider_earnings_by_date(start_date, end_date) function
- Same as get_provider_earnings but filtered by date range for sales report filtering

### 5. create_order_dispute RPC
- Validates the order belongs to the complainant (customer) or contains provider's products
- Inserts dispute with status 'open'
*/

-- ── 1. Fix platform_settings RLS ──────────────────────────────────
DROP POLICY IF EXISTS "Admins can upsert platform settings" ON platform_settings;
CREATE POLICY "Admins can upsert platform settings"
ON platform_settings FOR INSERT TO authenticated
WITH CHECK (is_admin_with_permission('system_configuration'));

DROP POLICY IF EXISTS "Admins can update platform settings" ON platform_settings;
CREATE POLICY "Admins can update platform settings"
ON platform_settings FOR UPDATE TO authenticated
USING (is_admin_with_permission('system_configuration'))
WITH CHECK (is_admin_with_permission('system_configuration'));

-- ── 2. Create order_disputes table ────────────────────────────────
CREATE TABLE IF NOT EXISTS order_disputes (
  id               uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id         uuid        NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  complainant_id   uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  complainant_role text        NOT NULL DEFAULT 'customer'
                               CHECK (complainant_role IN ('customer','provider')),
  dispute_type     text        NOT NULL
                               CHECK (dispute_type IN ('item_not_received','item_damaged','wrong_item','quality_issue','refund_request','delivery_delay','billing_error','other')),
  reason           text        NOT NULL,
  description      text        NOT NULL,
  status           text        NOT NULL DEFAULT 'open'
                               CHECK (status IN ('open','under_review','resolved','dismissed')),
  resolution_notes text,
  resolved_by      uuid        REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at      timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE order_disputes ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_order_disputes_order_id ON order_disputes(order_id);
CREATE INDEX IF NOT EXISTS idx_order_disputes_status ON order_disputes(status);
CREATE INDEX IF NOT EXISTS idx_order_disputes_complainant_id ON order_disputes(complainant_id);

-- RLS: customers can read their own disputes
DROP POLICY IF EXISTS "Customers read own order disputes" ON order_disputes;
CREATE POLICY "Customers read own order disputes"
ON order_disputes FOR SELECT TO authenticated
USING (complainant_id = auth.uid() OR order_id IN (
  SELECT o.id FROM orders o WHERE o.user_id = auth.uid()
));

-- RLS: providers can read disputes on orders containing their products
DROP POLICY IF EXISTS "Providers read disputes on their orders" ON order_disputes;
CREATE POLICY "Providers read disputes on their orders"
ON order_disputes FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = order_disputes.order_id AND p.provider_id = auth.uid()
  )
);

-- RLS: customers can create disputes for their own orders
DROP POLICY IF EXISTS "Customers create own order disputes" ON order_disputes;
CREATE POLICY "Customers create own order disputes"
ON order_disputes FOR INSERT TO authenticated
WITH CHECK (
  complainant_id = auth.uid()
  AND order_id IN (SELECT o.id FROM orders o WHERE o.user_id = auth.uid())
);

-- RLS: customers can update their own disputes (e.g. add more info)
DROP POLICY IF EXISTS "Customers update own order disputes" ON order_disputes;
CREATE POLICY "Customers update own order disputes"
ON order_disputes FOR UPDATE TO authenticated
USING (complainant_id = auth.uid())
WITH CHECK (complainant_id = auth.uid());

-- updated_at trigger
CREATE OR REPLACE FUNCTION update_order_disputes_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS order_disputes_updated_at ON order_disputes;
CREATE TRIGGER order_disputes_updated_at BEFORE UPDATE ON order_disputes
FOR EACH ROW EXECUTE FUNCTION update_order_disputes_updated_at();

-- ── 3. get_product_sales_count function ───────────────────────────
CREATE OR REPLACE FUNCTION get_product_sales_count(p_product_id uuid)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_count integer;
BEGIN
  SELECT COALESCE(SUM(oi.quantity), 0)::integer INTO v_count
  FROM order_items oi
  JOIN orders o ON o.id = oi.order_id
  WHERE oi.product_id = p_product_id AND o.status <> 'cancelled';
  RETURN v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION get_product_sales_count TO anon, authenticated;

-- ── 4. get_provider_earnings_by_date function ─────────────────────
CREATE OR REPLACE FUNCTION get_provider_earnings_by_date(
  p_start_date date DEFAULT NULL,
  p_end_date   date DEFAULT NULL,
  p_provider_id uuid DEFAULT NULL
)
RETURNS TABLE(
  product_id uuid, product_name text, total_qty_sold bigint,
  total_revenue numeric, currency text, last_sale_at timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_id uuid := COALESCE(p_provider_id, auth.uid());
BEGIN
  RETURN QUERY
  SELECT oi.product_id, oi.product_name,
    SUM(oi.quantity)::bigint, SUM(oi.subtotal), oi.currency, MAX(o.created_at)
  FROM order_items oi
  JOIN orders o ON o.id = oi.order_id
  JOIN products pr ON pr.id = oi.product_id
  WHERE pr.provider_id = v_id
    AND o.status <> 'cancelled'
    AND (p_start_date IS NULL OR o.created_at >= p_start_date)
    AND (p_end_date IS NULL OR o.created_at < (p_end_date + interval '1 day'))
  GROUP BY oi.product_id, oi.product_name, oi.currency
  ORDER BY SUM(oi.subtotal) DESC;
END;
$$;

GRANT EXECUTE ON FUNCTION get_provider_earnings_by_date TO authenticated;

-- ── 5. create_order_dispute function ──────────────────────────────
CREATE OR REPLACE FUNCTION create_order_dispute(
  p_order_id        uuid,
  p_dispute_type    text,
  p_reason          text,
  p_description     text
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_dispute_id uuid;
  v_is_customer boolean := false;
BEGIN
  SELECT EXISTS(SELECT 1 FROM orders WHERE id = p_order_id AND user_id = auth.uid())
  INTO v_is_customer;

  IF NOT v_is_customer THEN
    RAISE EXCEPTION 'You can only dispute your own orders';
  END IF;

  INSERT INTO order_disputes (order_id, complainant_id, complainant_role, dispute_type, reason, description)
  VALUES (p_order_id, auth.uid(), 'customer', p_dispute_type, p_reason, p_description)
  RETURNING id INTO v_dispute_id;

  RETURN jsonb_build_object('dispute_id', v_dispute_id, 'status', 'open');
END;
$$;

GRANT EXECUTE ON FUNCTION create_order_dispute TO authenticated;

-- ── 6. admin_resolve_order_dispute function ───────────────────────
CREATE OR REPLACE FUNCTION admin_resolve_order_dispute(
  p_dispute_id       uuid,
  p_resolution       text,
  p_notes            text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT is_admin_with_permission('system_configuration') THEN
    RAISE EXCEPTION 'Unauthorized: admin access required';
  END IF;

  UPDATE order_disputes
  SET status = p_resolution,
      resolution_notes = p_notes,
      resolved_by = auth.uid(),
      resolved_at = now(),
      updated_at = now()
  WHERE id = p_dispute_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Dispute not found';
  END IF;

  RETURN jsonb_build_object('success', true, 'dispute_id', p_dispute_id, 'status', p_resolution);
END;
$$;

GRANT EXECUTE ON FUNCTION admin_resolve_order_dispute TO authenticated;

-- ── 7. admin_get_all_order_disputes function ──────────────────────
CREATE OR REPLACE FUNCTION admin_get_all_order_disputes(
  p_status text DEFAULT NULL,
  p_limit  int  DEFAULT 200,
  p_offset int  DEFAULT 0
) RETURNS TABLE(
  id uuid, order_id uuid, order_number text, complainant_id uuid,
  complainant_role text, dispute_type text, reason text, description text,
  status text, resolution_notes text, resolved_by uuid, resolved_at timestamptz,
  created_at timestamptz, updated_at timestamptz,
  complainant_name text, complainant_email text,
  order_total numeric, order_status text,
  items jsonb
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT is_admin_with_permission('system_configuration') THEN
    RAISE EXCEPTION 'Unauthorized: admin access required';
  END IF;

  RETURN QUERY
  SELECT d.id, d.order_id, o.order_number, d.complainant_id,
    d.complainant_role, d.dispute_type, d.reason, d.description,
    d.status, d.resolution_notes, d.resolved_by, d.resolved_at,
    d.created_at, d.updated_at,
    o.shipping_name,
    '', -- complainant_email (not accessible via anon key)
    o.total, o.status,
    COALESCE(
      (SELECT jsonb_agg(jsonb_build_object(
        'product_name', oi.product_name, 'quantity', oi.quantity,
        'subtotal', oi.subtotal, 'currency', oi.currency,
        'provider_name', pr.full_name
      ))
      FROM order_items oi
      LEFT JOIN products p ON p.id = oi.product_id
      LEFT JOIN profiles pr ON pr.id = p.provider_id
      WHERE oi.order_id = o.id),
      '[]'::jsonb
    ) AS items
  FROM order_disputes d
  JOIN orders o ON o.id = d.order_id
  WHERE (p_status IS NULL OR d.status = p_status)
  ORDER BY d.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END;
$$;

GRANT EXECUTE ON FUNCTION admin_get_all_order_disputes TO authenticated;
