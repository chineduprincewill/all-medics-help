
/*
# Add delivery coordinates to orders and create payout system

## Changes
- Drops old place_order function (10-param signature) and replaces with 12-param version (adds lat/lng)
- Adds delivery_latitude, delivery_longitude to orders table
- Creates platform_settings table with default 10% commission
- Creates payout_requests table for provider withdrawal requests
- Adds get_provider_earnings(), admin_get_payout_requests(), admin_process_payout_request() functions
*/

-- ── delivery coordinates on orders ───────────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='delivery_latitude') THEN
    ALTER TABLE orders ADD COLUMN delivery_latitude float8;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='delivery_longitude') THEN
    ALTER TABLE orders ADD COLUMN delivery_longitude float8;
  END IF;
END $$;

-- ── replace place_order ──────────────────────────────────────────
DROP FUNCTION IF EXISTS place_order(jsonb,text,text,text,text,text,text,text,text,text);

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
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
    v_order_number, auth.uid(), 'confirmed', v_subtotal, v_subtotal,
    p_shipping_name, p_shipping_email, p_shipping_phone,
    p_shipping_address, p_shipping_city, p_shipping_state, p_shipping_country, p_shipping_postal_code,
    p_delivery_latitude, p_delivery_longitude, p_notes
  ) RETURNING id INTO v_order_id;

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

-- ── platform_settings ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS platform_settings (
  key        text PRIMARY KEY,
  value      text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE platform_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read platform settings" ON platform_settings;
CREATE POLICY "Anyone can read platform settings" ON platform_settings FOR SELECT
  TO anon, authenticated USING (true);

INSERT INTO platform_settings (key, value) VALUES ('payout_commission_pct', '10') ON CONFLICT (key) DO NOTHING;

-- ── payout_requests ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payout_requests (
  id               uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id      uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount_requested numeric(12,2) NOT NULL,
  commission_pct   numeric(5,2) NOT NULL DEFAULT 10,
  commission_amount numeric(12,2) NOT NULL,
  payout_amount    numeric(12,2) NOT NULL,
  bank_name        text        NOT NULL,
  account_number   text        NOT NULL,
  account_name     text        NOT NULL,
  status           text        NOT NULL DEFAULT 'pending'
                               CHECK (status IN ('pending','approved','rejected','paid')),
  admin_notes      text,
  processed_by     uuid        REFERENCES auth.users(id),
  processed_at     timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE payout_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Providers insert own payout requests" ON payout_requests;
CREATE POLICY "Providers insert own payout requests" ON payout_requests FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = provider_id);

DROP POLICY IF EXISTS "Providers read own payout requests" ON payout_requests;
CREATE POLICY "Providers read own payout requests" ON payout_requests FOR SELECT
  TO authenticated USING (auth.uid() = provider_id);

-- ── helper functions ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION get_provider_earnings(p_provider_id uuid DEFAULT NULL)
RETURNS TABLE (
  product_id      uuid,
  product_name    text,
  total_qty_sold  bigint,
  total_revenue   numeric,
  currency        text,
  last_sale_at    timestamptz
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
  WHERE pr.provider_id = v_id AND o.status <> 'cancelled'
  GROUP BY oi.product_id, oi.product_name, oi.currency
  ORDER BY SUM(oi.subtotal) DESC;
END;
$$;
GRANT EXECUTE ON FUNCTION get_provider_earnings TO authenticated;

CREATE OR REPLACE FUNCTION admin_get_payout_requests(p_status text DEFAULT NULL)
RETURNS TABLE (
  id               uuid,
  provider_id      uuid,
  provider_name    text,
  provider_email   text,
  amount_requested numeric,
  commission_pct   numeric,
  commission_amount numeric,
  payout_amount    numeric,
  bank_name        text,
  account_number   text,
  account_name     text,
  status           text,
  admin_notes      text,
  processed_at     timestamptz,
  created_at       timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT pr.id, pr.provider_id,
    COALESCE(p.full_name, '') AS provider_name,
    u.email AS provider_email,
    pr.amount_requested, pr.commission_pct, pr.commission_amount, pr.payout_amount,
    pr.bank_name, pr.account_number, pr.account_name,
    pr.status, pr.admin_notes, pr.processed_at, pr.created_at
  FROM payout_requests pr
  LEFT JOIN profiles p ON p.id = pr.provider_id
  LEFT JOIN auth.users u ON u.id = pr.provider_id
  WHERE p_status IS NULL OR pr.status = p_status
  ORDER BY pr.created_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION admin_process_payout_request(
  p_request_id uuid,
  p_action     text,
  p_notes      text DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF p_action NOT IN ('approved','rejected','paid') THEN
    RAISE EXCEPTION 'Invalid action: %', p_action;
  END IF;
  UPDATE payout_requests
  SET status=p_action, admin_notes=COALESCE(p_notes,admin_notes),
      processed_by=auth.uid(), processed_at=now(), updated_at=now()
  WHERE id=p_request_id;
END;
$$;
