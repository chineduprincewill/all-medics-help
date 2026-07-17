/*
# Product Purchases Table and Post-Purchase Manual Unlock

## Changes

1. New Tables
   - `product_purchases`: Records confirmed purchases by authenticated users.
     - `id` (uuid, PK)
     - `user_id` (uuid, FK auth.users) — the buyer
     - `product_id` (uuid, FK products) — the purchased product
     - `purchased_at` (timestamptz) — when the purchase was recorded
     - `order_reference` (text, optional) — external order/payment reference

2. Modified Functions
   - `get_product_manual_url`: Updated to allow password-protected manuals to be
     downloaded for free by authenticated users who have a matching row in
     `product_purchases`. The password is still required for non-purchasers.

3. Security
   - RLS enabled on `product_purchases`.
   - Authenticated users can INSERT and SELECT their own purchases.
   - Providers can SELECT purchases for products they own (for analytics).
*/

CREATE TABLE IF NOT EXISTS product_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  purchased_at timestamptz NOT NULL DEFAULT now(),
  order_reference text,
  UNIQUE (user_id, product_id)
);

ALTER TABLE product_purchases ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "buyers_select_own_purchases" ON product_purchases;
CREATE POLICY "buyers_select_own_purchases" ON product_purchases FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "buyers_insert_own_purchases" ON product_purchases;
CREATE POLICY "buyers_insert_own_purchases" ON product_purchases FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

-- Providers can see who bought their products
DROP POLICY IF EXISTS "providers_view_product_purchases" ON product_purchases;
CREATE POLICY "providers_view_product_purchases" ON product_purchases FOR SELECT
TO authenticated USING (
  EXISTS (
    SELECT 1 FROM products
    WHERE products.id = product_purchases.product_id
      AND products.provider_id = auth.uid()
  )
);

-- Updated function: authenticated users who have purchased the product
-- can download the manual without a password.
CREATE OR REPLACE FUNCTION get_product_manual_url(
  p_product_id uuid,
  p_password text DEFAULT NULL
)
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT p.user_manual_url
  FROM products p
  WHERE p.id = p_product_id
    AND p.is_published = true
    AND p.user_manual_url IS NOT NULL
    AND (
      -- Free manual: no password required
      p.user_manual_is_paid = false
      OR
      -- Paid manual: correct password supplied
      (p.user_manual_is_paid = true AND p.user_manual_password = p_password)
      OR
      -- Paid manual: authenticated user has purchased this product
      (
        p.user_manual_is_paid = true
        AND auth.uid() IS NOT NULL
        AND EXISTS (
          SELECT 1 FROM product_purchases pp
          WHERE pp.product_id = p_product_id
            AND pp.user_id = auth.uid()
        )
      )
    );
$$;
