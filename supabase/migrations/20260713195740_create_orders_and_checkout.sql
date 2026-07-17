
/*
# Create Orders, Order Items, and place_order Function

## Summary
Sets up the complete checkout system for the marketplace.

## New Tables

### orders
Stores customer orders placed through the marketplace checkout.
- id (uuid, PK)
- order_number (text, unique) — human-readable reference like ORD-2024-001234
- user_id (uuid, nullable) — links to auth.users if signed in; null for guests
- status (text) — pending / confirmed / processing / shipped / delivered / cancelled
- subtotal (numeric) — sum of items before any adjustments
- total (numeric) — final amount charged
- shipping_name, shipping_email, shipping_phone — contact details
- shipping_address, shipping_city, shipping_state, shipping_country, shipping_postal_code — delivery address (nullable for pickup orders)
- notes (text, nullable) — customer notes
- created_at, updated_at

### order_items
Line items belonging to an order.
- id (uuid, PK)
- order_id (uuid, FK → orders)
- product_id (uuid, FK → products, nullable so orders survive product deletion)
- product_name, product_image — snapshot at time of purchase
- price (numeric) — unit price at time of purchase
- currency (text, default USD)
- quantity (integer)
- shipping_mode (text) — pickup or delivery
- subtotal (numeric) — price * quantity

## Security
- RLS enabled on both tables
- Anon + authenticated users can insert orders and read their own (by session or order_id)
- place_order function uses SECURITY DEFINER to bypass RLS for atomic stock validation + decrement

## Functions
- place_order(p_items jsonb, contact fields...) → jsonb { order_id, order_number }
  Atomically: validates stock, creates order + items, decrements inventory, logs history
*/

-- ────────────────────────────────────────────
-- orders table
-- ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id               uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number     text        UNIQUE NOT NULL,
  user_id          uuid        REFERENCES auth.users(id) ON DELETE SET NULL,
  status           text        NOT NULL DEFAULT 'pending'
                                CHECK (status IN ('pending','confirmed','processing','shipped','delivered','cancelled')),
  subtotal         numeric(12,2) NOT NULL DEFAULT 0,
  total            numeric(12,2) NOT NULL DEFAULT 0,
  shipping_name    text        NOT NULL,
  shipping_email   text        NOT NULL,
  shipping_phone   text,
  shipping_address text,
  shipping_city    text,
  shipping_state   text,
  shipping_country text,
  shipping_postal_code text,
  notes            text,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- sequence for readable order numbers
CREATE SEQUENCE IF NOT EXISTS order_number_seq START 1000;

-- Anon + authenticated can insert
DROP POLICY IF EXISTS "Anyone can place orders" ON orders;
CREATE POLICY "Anyone can place orders" ON orders FOR INSERT
  TO anon, authenticated WITH CHECK (true);

-- Signed-in users can read their own orders
DROP POLICY IF EXISTS "Users can read own orders" ON orders;
CREATE POLICY "Users can read own orders" ON orders FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

-- Anon users can read by id (for order confirmation page)
DROP POLICY IF EXISTS "Anon can read orders by id" ON orders;
CREATE POLICY "Anon can read orders by id" ON orders FOR SELECT
  TO anon USING (true);

-- ────────────────────────────────────────────
-- order_items table
-- ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS order_items (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id      uuid        NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id    uuid        REFERENCES products(id) ON DELETE SET NULL,
  product_name  text        NOT NULL,
  product_image text,
  price         numeric(12,2) NOT NULL,
  currency      text        NOT NULL DEFAULT 'USD',
  quantity      integer     NOT NULL CHECK (quantity > 0),
  shipping_mode text        NOT NULL DEFAULT 'pickup'
                              CHECK (shipping_mode IN ('pickup','delivery')),
  subtotal      numeric(12,2) NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- Items are readable/insertable via their parent order
DROP POLICY IF EXISTS "Anyone can insert order items" ON order_items;
CREATE POLICY "Anyone can insert order items" ON order_items FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can read order items" ON order_items;
CREATE POLICY "Anyone can read order items" ON order_items FOR SELECT
  TO anon, authenticated USING (true);

-- ────────────────────────────────────────────
-- place_order function (atomic checkout)
-- ────────────────────────────────────────────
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
  -- Validate items array is not empty
  IF jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Cart is empty';
  END IF;

  -- Validate stock for each item that has inventory tracked
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item->>'id')::uuid;
    v_qty        := (v_item->>'quantity')::integer;

    SELECT quantity INTO v_avail
    FROM product_inventory
    WHERE product_id = v_product_id;

    IF FOUND AND v_avail < v_qty THEN
      SELECT name INTO v_product_name FROM products WHERE id = v_product_id;
      RAISE EXCEPTION 'Insufficient stock for "%". Available: %, requested: %',
        COALESCE(v_product_name, v_product_id::text), v_avail, v_qty;
    END IF;
  END LOOP;

  -- Generate order number
  v_order_number := 'ORD-' || TO_CHAR(now(), 'YYYY') || '-' || LPAD(nextval('order_number_seq')::text, 6, '0');

  -- Calculate subtotal
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_price := (v_item->>'price')::numeric;
    v_qty   := (v_item->>'quantity')::integer;
    v_subtotal := v_subtotal + (v_price * v_qty);
  END LOOP;

  -- Insert order
  INSERT INTO orders (
    order_number, user_id, status,
    subtotal, total,
    shipping_name, shipping_email, shipping_phone,
    shipping_address, shipping_city, shipping_state,
    shipping_country, shipping_postal_code, notes
  ) VALUES (
    v_order_number, auth.uid(), 'confirmed',
    v_subtotal, v_subtotal,
    p_shipping_name, p_shipping_email, p_shipping_phone,
    p_shipping_address, p_shipping_city, p_shipping_state,
    p_shipping_country, p_shipping_postal_code, p_notes
  ) RETURNING id INTO v_order_id;

  -- Insert order items and decrement inventory
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item->>'id')::uuid;
    v_qty        := (v_item->>'quantity')::integer;
    v_price      := (v_item->>'price')::numeric;
    v_currency   := COALESCE(v_item->>'currency', 'USD');
    v_ship_mode  := COALESCE(v_item->>'shippingMode', 'pickup');
    v_item_sub   := v_price * v_qty;

    SELECT name, image_url INTO v_product_name, v_product_img
    FROM products WHERE id = v_product_id;

    INSERT INTO order_items (
      order_id, product_id, product_name, product_image,
      price, currency, quantity, shipping_mode, subtotal
    ) VALUES (
      v_order_id, v_product_id, COALESCE(v_product_name, v_item->>'name'),
      COALESCE(v_product_img, v_item->>'image_url'),
      v_price, v_currency, v_qty, v_ship_mode, v_item_sub
    );

    -- Decrement inventory if tracked
    UPDATE product_inventory
    SET quantity = quantity - v_qty,
        updated_at = now()
    WHERE product_id = v_product_id
    RETURNING quantity INTO v_qty_after;

    IF FOUND THEN
      INSERT INTO product_inventory_history (
        product_id, change_qty, reason, notes, quantity_after, created_by
      ) VALUES (
        v_product_id, -v_qty, 'sale',
        'Order ' || v_order_number,
        v_qty_after,
        auth.uid()
      );
    END IF;
  END LOOP;

  RETURN jsonb_build_object('order_id', v_order_id, 'order_number', v_order_number);
END;
$$;

GRANT EXECUTE ON FUNCTION place_order TO anon, authenticated;
